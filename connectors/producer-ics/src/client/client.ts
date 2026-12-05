import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Array as Arr, Config, Context, Duration, Effect, Layer, Redacted } from "effect";
import { constTrue } from "effect/Function";
import { HttpClient, HttpClientRequest } from "effect/http";
import { createHash } from "node:crypto";

import { type IcsConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);

export type CalendarSource = {
  readonly id: string;
  readonly host: string;
  readonly url: Redacted.Redacted<string>;
};

export type IcsClientService = {
  readonly calendars: ReadonlyArray<CalendarSource>;
  readonly download: (calendar: CalendarSource) => Effect.Effect<string, ConnectorError>;
};

export class IcsClient extends Context.Service<IcsClient, IcsClientService>()(
  "@useairfoil/producer-ics/IcsClient",
) {}

export const parseCalendarUrls = (value: string) =>
  Effect.forEach(
    value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter((item) => item !== ""),
    (item, index) => {
      const url = URL.parse(item.replace(/^webcal:\/\//i, "https://"));
      return url?.protocol === "https:"
        ? Effect.succeed({
            id: createHash("sha256").update(url.href).digest("hex").slice(0, 16),
            host: url.host,
            url: Redacted.make(url.href),
          })
        : Effect.fail(
            new ConnectorError({
              message: `Calendar URL ${index + 1} is not a valid https or webcal URL`,
            }),
          );
    },
  ).pipe(
    Effect.map(Arr.dedupeWith((a, b) => a.id === b.id)),
    Effect.filterOrFail(
      Arr.isReadonlyArrayNonEmpty,
      () => new ConnectorError({ message: "ICS_CALENDAR_URLS has no calendar URL" }),
    ),
  );

export const make = Effect.fnUntraced(function* (config: Pick<IcsConfig, "calendarUrls">) {
  const calendars = yield* parseCalendarUrls(Redacted.value(config.calendarUrls));
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.accept("text/calendar")),
    HttpClient.filterStatusOk,
    HttpClient.transform((effect) =>
      effect.pipe(
        Effect.timeout(attemptTimeout),
        // HTTP client spans record the full URL, which is secret.
        Effect.provideService(HttpClient.TracerDisabledWhen, constTrue),
      ),
    ),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const download = (calendar: CalendarSource) =>
    client.get(Redacted.value(calendar.url)).pipe(
      Effect.flatMap((response) => response.text),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `Calendar ${calendar.id} on ${calendar.host} failed to download: ${
              error._tag === "TimeoutError"
                ? "timed out"
                : error.response
                  ? `HTTP ${error.response.status}`
                  : error.reason._tag
            }`,
          }),
      ),
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: calendar.host },
      }),
    );

  return IcsClient.of({ calendars, download });
});

export const layer = (
  config: Pick<IcsConfig, "calendarUrls">,
): Layer.Layer<IcsClient, ConnectorError, HttpClient.HttpClient> =>
  Layer.effect(IcsClient)(make(config));

export const layerConfig = (
  config: Config.Wrap<IcsConfig>,
): Layer.Layer<IcsClient, Config.ConfigError | ConnectorError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
