import type { Identified } from "@useairfoil/connector-kit";
import type { Schema } from "effect";

export type EventRow = { readonly id: string; readonly version: Date };

export type EventSpec<Row extends EventRow> = {
  readonly name: string;
  readonly table: string;
  readonly websiteColumn: string;
  readonly timeColumn: string;
  /** Selected as they are, and hashed into the row ID. */
  readonly columns: ReadonlyArray<keyof Row & string>;
  /** Lists and maps. Selected, but not hashed. */
  readonly collections?: ReadonlyArray<keyof Row & string>;
  /** Databuddy fails a result over 10 MB, so long rows need smaller pages. */
  readonly pageSize: number;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
};
