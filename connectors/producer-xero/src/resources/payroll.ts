import type { ConnectorError } from "@useairfoil/connector-kit";

import { Effect, Schema } from "effect";

import { allPages, type Params, type XeroClientService } from "../client/client";

// Payroll UK and NZ share this API shape.
const basePath = "/payroll.xro/2.0";
const pageSize = 100;

// Some lists answer 200 with a `null` list and a 404 problem when there is nothing.
export const pages = <A>(
  client: XeroClientService,
  key: string,
  item: Schema.Decoder<A>,
  path: string,
  params: Params = {},
) =>
  allPages(pageSize, (page) =>
    client
      .get(Schema.Struct({ [key]: Schema.NullOr(Schema.Array(item)) }), `${basePath}/${path}`, {
        params: { ...params, page },
      })
      .pipe(Effect.map((body) => body[key] ?? [])),
  );

export const one = <A>(
  client: XeroClientService,
  key: string,
  item: Schema.Decoder<A>,
  path: string,
) =>
  client
    .get(Schema.Struct({ [key]: item }), `${basePath}/${path}`)
    .pipe(Effect.map((body) => body[key]));

/** Reads a list for each employee. One call per employee, so these tables are weekly. */
export const perEmployee = <Row>(
  client: XeroClientService,
  read: (employee: {
    readonly employeeID: string;
  }) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  pages(client, "employees", Schema.Struct({ employeeID: Schema.String }), "Employees").pipe(
    Effect.flatMap((employees) => Effect.forEach(employees, read)),
    Effect.map((lists) => lists.flat()),
  );
