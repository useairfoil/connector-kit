import { Effect, Schedule, type Duration } from "effect";

export type TableRetryOptions = {
  readonly interval: Duration.Input;
  /** Retries after the initial attempt. */
  readonly times: number;
};

/** The catalog itself is failing, not one table. */
export const isTransientStatus = (status: number | undefined) =>
  status === 408 || status === 429 || (status !== undefined && status >= 500 && status <= 599);

/** Retries transient catalog responses at the request boundary. */
export const retryCatalogRequest = <A, E extends { readonly status?: number }, R>(
  request: Effect.Effect<A, E, R>,
  options?: TableRetryOptions,
) =>
  options === undefined
    ? request
    : request.pipe(
        Effect.retry({
          schedule: Schedule.spaced(options.interval),
          times: options.times,
          while: (error) => isTransientStatus(error.status),
        }),
      );
