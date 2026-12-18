import { Auth, ConnectorError, Telemetry } from "@useairfoil/connector-kit";
import { Context, Duration, Effect, Layer, Redacted, Schedule, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { LinkedInAdsConfig } from "../manifest";

type AuthConfig = Pick<LinkedInAdsConfig, "clientId" | "clientSecret" | "refreshToken">;

export type LinkedInAdsAuthService = Auth.TokenCache<ConnectorError>;

export class LinkedInAdsAuth extends Context.Service<LinkedInAdsAuth, LinkedInAdsAuthService>()(
  "@useairfoil/producer-linkedin-ads/LinkedInAdsAuth",
) {}

const tokenUrl = "https://www.linkedin.com/oauth/v2/accessToken";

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
          message:
            error === "invalid_client"
              ? "LinkedIn rejected the client ID or secret"
              : error === "invalid_request" || error === "invalid_grant"
                ? "LinkedIn rejected the refresh token. It may have expired or been revoked; sign in again."
                : `LinkedIn returned ${response.status} for the OAuth token`,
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
  const request = HttpClientRequest.post(tokenUrl).pipe(
    HttpClientRequest.acceptJson,
    HttpClientRequest.bodyUrlParams({
      grant_type: "refresh_token",
      refresh_token: Redacted.value(config.refreshToken),
      client_id: config.clientId,
      client_secret: Redacted.value(config.clientSecret),
    }),
  );

  return yield* Auth.makeTokenCache({
    acquire: Effect.gen(function* () {
      const response = yield* client
        .execute(request)
        .pipe(
          Effect.mapError(
            (cause) =>
              new ConnectorError({ message: "LinkedIn OAuth token request failed", cause }),
          ),
        );
      const body = yield* HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(TokenResponseSchema)(ok).pipe(
            Effect.mapError(
              (cause) =>
                new ConnectorError({ message: "Invalid LinkedIn OAuth token response", cause }),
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
        attributes: { [Telemetry.Attr.apiPath]: "/oauth/v2/accessToken" },
      }),
    ),
  });
});

export const layer = (
  config: AuthConfig,
): Layer.Layer<LinkedInAdsAuth, never, HttpClient.HttpClient> =>
  Layer.effect(LinkedInAdsAuth)(make(config));
