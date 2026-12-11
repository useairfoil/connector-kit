import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { makeConnector } from "./helpers";

const activity = (id: string) => ({ id, event_type: "contact.created", created_at: 1 });

// The list only pages forward, so the last page is read again on each run.
it.effect("sends each contact activity once", () =>
  Effect.gen(function* () {
    let data = [activity("a1"), activity("a2")];
    const { resource } = yield* makeConnector(() => ({ data, pages: { next: null } }));
    const fetch = resource("contact_activities")?.changes?.fetch;
    if (fetch === undefined) return expect.unreachable();

    const first = yield* fetch({ cursor: "2026-12-01T00:00:00.000Z" });
    const again = yield* fetch({ cursor: first.cursor });
    data = [...data, activity("a3")];
    const added = yield* fetch({ cursor: again.cursor });

    expect(
      [first, again, added].map(({ rows }) =>
        rows.map((row) => ("id" in row ? row.id : undefined)),
      ),
    ).toEqual([["a1", "a2"], [], ["a3"]]);
  }),
);
