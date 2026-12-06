import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect } from "effect";

import { AclRuleApiSchema, AclRuleSchema } from "../schemas/acl";
import {
  CalendarSyncSchema,
  calendarPath,
  checkList,
  changesInterval,
  decodeCursor,
  type ResourceContext,
} from "./shared";

const decode = decodeCursor(CalendarSyncSchema, {});

export const makeAclRules = ({ client, calendars, selected }: ResourceContext) =>
  Resource.entity({
    name: "acl_rules",
    rowSchema: AclRuleSchema,
    version: "readAt",
    check: checkList(client, AclRuleApiSchema, calendarPath("primary", "/acl")),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const previous = yield* decode(cursor);
          const shared = (yield* calendars).filter(
            // Only owners can see who a calendar is shared with.
            (calendar) => selected(calendar) && calendar.accessRole === "owner",
          );
          const reads = yield* Effect.forEach(
            shared,
            (calendar) =>
              client
                .sync(AclRuleApiSchema, calendarPath(calendar.id, "/acl"), {
                  syncToken: previous[calendar.id]?.syncToken,
                  showDeleted: true,
                  maxResults: 250,
                })
                .pipe(Effect.map((page) => ({ calendarId: calendar.id, ...page }))),
            { concurrency: "unbounded" },
          );
          const readAt = yield* DateTime.nowAsDate;
          return {
            rows: reads.flatMap(({ calendarId, items }) =>
              items.map((rule) => ({
                id: `${calendarId}:${rule.id}`,
                calendarId,
                ruleId: rule.id,
                scopeType: rule.scope.type,
                scopeValue: rule.scope.value,
                role: rule.role,
                readAt,
                // A removed rule comes back with role `none`.
                _af_deleted: rule.role === "none",
              })),
            ),
            cursor: JSON.stringify(
              Object.fromEntries(
                reads.map(({ calendarId, nextSyncToken }) => [
                  calendarId,
                  { syncToken: nextSyncToken },
                ]),
              ),
            ),
          };
        }),
    }),
  });
