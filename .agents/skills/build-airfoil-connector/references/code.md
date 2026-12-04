# Code

Someone opening the connector for the first time should find it easy to read.

## Layout

Follow the template and the other connectors. Keep `connector.ts` thin. Split a
file into a folder when it passes about 300 lines.

## Client

The client holds all API work: auth, headers, retries, rate limits, paging and
decoding. Resources just call it. Write paging once.

## Resources and schemas

Keep each resource in its own file. A small shared helper is fine when
resources look alike, but don't build a framework.

One schema per resource decodes the API response into the row. Don't add a
second schema and map each field by hand.

Follow the provider docs for required and nullable fields. Don't make
everything optional just to be safe.

## Demo

`src/demo/` makes fake rows for every resource with `Demo.define`. See the
Connector Kit README and the other connectors' demos, and name things the way
they do.

- Rows look like the provider's: real ID formats, statuses and units. Keys
  come from the group index, links point to rows that exist, and dates don't
  pass the run time.
- Fixed data, such as a catalog, goes in `setup`. One group is one related
  unit, such as a customer and their orders.
- If the provider keeps limited history, set `group.count`.
- The run shares one seeded Faker, so moving a call changes the data and the
  snapshots.

## Tests

Fake the client with a layer, not a cast.
