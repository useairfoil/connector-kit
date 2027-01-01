import { Data } from "effect";

/** Error returned when ingestion fails. */
export class IngestorError extends Data.TaggedError("IngestorError")<{
  readonly message: string;
  readonly cause?: unknown;
  /** The engine stopped accepting writes on this stream, e.g. after the table was deleted. A new stream may succeed. */
  readonly fenced?: boolean;
  /** The stream ended, so every later push on it fails too. Open a new one to continue. */
  readonly closed?: boolean;
}> {}
