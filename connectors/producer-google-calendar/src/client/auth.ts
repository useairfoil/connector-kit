import { Auth, ConnectorError, Telemetry } from "@useairfoil/connector-kit";
import { Context, Duration, Effect, Layer, Redacted, Schedule, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { GoogleCalendarConfig } from "../manifest";

type AuthConfig = Pick<GoogleCalendarConfig, "clientId" | "clientSecret" | "refreshToken">;

export type GoogleCalendarAuthService = Auth.TokenCache<ConnectorError>;

export class GoogleCalendarAuth extends Context.Service<
  GoogleCalendarAuth,
  GoogleCalendarAuthService
>()("@useairfoil/producer-google-calendar/GoogleCalendarAuth") {}

const tokenUrl = "https://oauth2.googleapis.com/token";

const TokenResponseSchema = Schema.Struct({
  access_token: Schema.String,
  expires_in: Schema.Number,
});

const TokenErrorSchema = Schema.Struct({ error: Schema.optional(Schema.String) });

const tokenError = (response: HttpClientResponse.HttpClientResponse) =>
  HttpClientResponse.schemaBodyJson(TokenErrorSchema)(response).pipe(
    Effect.map((body) => body.error),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((error) =>
      Effect.fail(
        new ConnectorError({
          // `invalid_grant` means the user removed access, or the token expired.
          message:
            error === "invalid_grant"
              ? "Google rejected the refresh token. Connect Google Calendar again."
              : error === "invalid_client" || error === "unauthorized_client"
                ? "Google rejected the OAuth client ID or secret"
                : `Google returned ${response.status} for the OAuth token`,
        }),
      ),
    ),
  );

export const make = Effect.fnUntraced(function* (config: AuthConfig) {
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.retryTransient({
      schedule: Schedule.exponential("250 millis").pipe(Schedule.jittered),
      times: 3,
    }),
  );

  return yield* Auth.makeTokenCache({
    acquire: Effect.gen(function* () {
      const response = yield* client
        .execute(
          HttpClientRequest.post(tokenUrl).pipe(
            HttpClientRequest.acceptJson,
            HttpClientRequest.bodyUrlParams({
              grant_type: "refresh_token",
              client_id: config.clientId,
              client_secret: Redacted.value(config.clientSecret),
              refresh_token: Redacted.value(config.refreshToken),
            }),
          ),
        )
        .pipe(
          Effect.mapError(
            (cause) => new ConnectorError({ message: "Google OAuth token request failed", cause }),
          ),
        );
      const body = yield* HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(TokenResponseSchema)(ok).pipe(
            Effect.mapError(
              (cause) =>
                new ConnectorError({ message: "Invalid Google OAuth token response", cause }),
            ),
          ),
        orElse: tokenError,
      });
      return {
        value: Redacted.make(body.access_token),
        expiresIn: Duration.seconds(body.expires_in),
      };
    }).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_auth", error)),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: "/token" },
      }),
    ),
  });
});

export const layer = (
  config: AuthConfig,
): Layer.Layer<GoogleCalendarAuth, never, HttpClient.HttpClient> =>
  Layer.effect(GoogleCalendarAuth)(make(config));
