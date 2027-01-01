import { Auth, ConnectorError, Telemetry } from "@useairfoil/connector-kit";
import { Context, Duration, Effect, Layer, Redacted, Schedule, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { XeroConnectionConfig } from "../manifest";

export type XeroAuthService = Auth.TokenCache<ConnectorError>;

export class XeroAuth extends Context.Service<XeroAuth, XeroAuthService>()(
  "@useairfoil/producer-xero/XeroAuth",
) {}

const tokenUrl = "https://identity.xero.com/connect/token";

// Xero refuses the whole token if it asks for a scope the app lacks, so payroll
// is asked for only when it is turned on.
const scopes = [
  "accounting.invoices.read",
  "accounting.payments.read",
  "accounting.banktransactions.read",
  "accounting.manualjournals.read",
  "accounting.contacts.read",
  "accounting.settings.read",
  "accounting.budgets.read",
  "accounting.attachments.read",
  "accounting.reports.profitandloss.read",
  "accounting.reports.balancesheet.read",
  "accounting.reports.trialbalance.read",
  "accounting.reports.banksummary.read",
  "accounting.reports.budgetsummary.read",
  "accounting.reports.executivesummary.read",
  "accounting.reports.aged.read",
  "accounting.reports.taxreports.read",
  "accounting.reports.tenninetynine.read",
  "assets.read",
  "projects.read",
  "files.read",
];

const payrollScopes = [
  "payroll.employees.read",
  "payroll.payruns.read",
  "payroll.payslip.read",
  "payroll.timesheets.read",
  "payroll.settings.read",
];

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
              ? "Xero rejected the client ID or secret"
              : error === "invalid_scope" || error === "unauthorized_client"
                ? `Xero rejected the token request (${error}). Check the app's scopes and plan.`
                : `Xero returned ${response.status} for the OAuth token`,
        }),
      ),
    ),
  );

export const make = Effect.fnUntraced(function* (config: XeroConnectionConfig) {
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
            HttpClientRequest.basicAuth(config.clientId, Redacted.value(config.clientSecret)),
            HttpClientRequest.bodyUrlParams({
              grant_type: "client_credentials",
              scope: [...scopes, ...(config.payroll ? payrollScopes : [])].join(" "),
            }),
          ),
        )
        .pipe(
          Effect.mapError(
            (cause) => new ConnectorError({ message: "Xero OAuth token request failed", cause }),
          ),
        );
      const body = yield* HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(TokenResponseSchema)(ok).pipe(
            Effect.mapError(
              (cause) =>
                new ConnectorError({ message: "Invalid Xero OAuth token response", cause }),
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
        attributes: { [Telemetry.Attr.apiPath]: "/connect/token" },
      }),
    ),
  });
});

export const layer = (
  config: XeroConnectionConfig,
): Layer.Layer<XeroAuth, never, HttpClient.HttpClient> => Layer.effect(XeroAuth)(make(config));
