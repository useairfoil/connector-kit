import { Effect, Layer, Redacted, Ref } from "effect";
import { readFileSync } from "node:fs";

import { IcsClient, IcsConnector } from "../src/index";

export const team = readFileSync(new URL("./fixtures/team.ics", import.meta.url), "utf8");

export const source = {
  id: "0123456789abcdef",
  host: "calendar.google.com",
  url: Redacted.make("https://calendar.google.com/calendar/ical/secret/basic.ics"),
};

export const makeConnector = (body: string) =>
  Effect.gen(function* () {
    const feed = yield* Ref.make(body);
    const connector = yield* IcsConnector.IcsConnector.pipe(
      Effect.provide(
        Layer.effect(IcsConnector.IcsConnector)(IcsConnector.make()).pipe(
          Layer.provide(
            Layer.succeed(IcsClient.IcsClient)({
              calendars: [source],
              download: () => Ref.get(feed),
            }),
          ),
        ),
      ),
    );
    return { connector, feed };
  });
