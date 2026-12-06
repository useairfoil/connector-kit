import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Schema } from "effect";

import { SettingFields, SettingSchema } from "../schemas/settings";
import {
  changesInterval,
  checkList,
  decodeCursor,
  type ResourceContext,
  SyncStateSchema,
} from "./shared";

const SettingApiSchema = Schema.Struct(SettingFields);

const path = "/users/me/settings";
const decode = decodeCursor(SyncStateSchema, {});

export const makeSettings = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "settings",
    rowSchema: SettingSchema,
    version: "readAt",
    check: checkList(client, SettingApiSchema, path),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const previous = yield* decode(cursor);
          const { items, nextSyncToken } = yield* client.sync(SettingApiSchema, path, {
            syncToken: previous.syncToken,
            maxResults: 250,
          });
          const readAt = yield* DateTime.nowAsDate;
          return {
            rows: items.map((setting) => ({ ...setting, readAt })),
            cursor: JSON.stringify({ syncToken: nextSyncToken }),
          };
        }),
    }),
  });
