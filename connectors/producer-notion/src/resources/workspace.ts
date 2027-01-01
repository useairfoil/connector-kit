import { Resource } from "@useairfoil/connector-kit";
import { Effect, Stream, Struct } from "effect";

import type { NotionClientService } from "../client/client";

import { CustomEmojiApi, CustomEmojiSchema, UserApi, UserSchema } from "../schemas/workspace";
import { daily, hourly, snapshot } from "./shared";

export const makeUsers = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "users",
    rowSchema: UserSchema,
    version: "readAt",
    ...Struct.pick(
      yield* snapshot(client.stream(UserApi, { path: "/users" }).pipe(Stream.runCollect), {
        interval: hourly,
      }),
      ["check", "changes"],
    ),
  });
});

export const makeCustomEmojis = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "custom_emojis",
    rowSchema: CustomEmojiSchema,
    version: "readAt",
    ...Struct.pick(
      yield* snapshot(
        client.stream(CustomEmojiApi, { path: "/custom_emojis" }).pipe(Stream.runCollect),
        { interval: daily },
      ),
      ["check", "changes"],
    ),
  });
});
