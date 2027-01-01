import type { Identified } from "@useairfoil/connector-kit";
import type { Schema } from "effect";

import type { SearchType } from "../../client/client";

/** API dimension names by column, in request order. */
export type Columns<Row> = { readonly [Column in keyof Row & string]?: string };

export type ReportSpec<Row extends object> = {
  readonly name: string;
  /** Never `date`: each request is one day. */
  readonly dimensions: Columns<Row>;
  readonly aggregationType?: "byPage";
  readonly types: ReadonlyArray<SearchType>;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
};
