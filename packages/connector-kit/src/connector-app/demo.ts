import { Config, DateTime, Effect, Option, Schema } from "effect";
import { Command, Flag } from "effect/cli";
import humanFormat from "human-format";

import { run, type DemoDefinition } from "../demo";
import { layerArrowFlightConfig } from "../ingestor/arrow-flight";
import { PlatformRuntimeKey } from "../runtime-config";

/** Reads byte sizes such as `512kB`, `128MB` or `1.5GB`. */
export const parseSize = (input: string): Option.Option<number> =>
  Option.liftThrowable(() => humanFormat.parse.bytes(input))().pipe(
    Option.filter((bytes) => Number.isSafeInteger(bytes) && bytes > 0),
  );

export const demoFlags = {
  size: Flag.String("size").pipe(
    Flag.withFallbackConfig(Config.NonEmptyString(PlatformRuntimeKey.demoSize)),
    Flag.filterMap(parseSize, () => "a size like 512kB, 128MB or 1.5GB"),
    Flag.withDescription(
      `Target demo size (e.g. 512kB, 128MB or 1.5GB). Falls back to ${PlatformRuntimeKey.demoSize}`,
    ),
  ),
  seed: Flag.Int("seed").pipe(
    Flag.withFallbackConfig(Config.Int(PlatformRuntimeKey.demoSeed)),
    Flag.optional,
    Flag.withDescription(`Random seed. Falls back to ${PlatformRuntimeKey.demoSeed}`),
  ),
  batchSize: Flag.Int("batch-size").pipe(
    Flag.withFallbackConfig(Config.Int(PlatformRuntimeKey.demoBatchSize)),
    Flag.withSchema(Schema.Int.check(Schema.isGreaterThan(0))),
    Flag.withDescription(
      `Maximum rows per ingestion batch (default: 500). Falls back to ${PlatformRuntimeKey.demoBatchSize}`,
    ),
    Flag.optional,
  ),
};

/**
 * Creates the command that writes demo data over Arrow Flight, then exits.
 * It reads hosted config and table bindings, so provide `RuntimeConfig.layerHosted()`.
 */
export const makeDemoCommand = (demo: DemoDefinition) =>
  Command.make("demo", demoFlags, ({ size, seed, batchSize }) =>
    Effect.gen(function* () {
      const now = yield* DateTime.nowAsDate;

      yield* run(demo, {
        bytes: size,
        seed: Option.getOrUndefined(seed),
        batchSize: Option.getOrUndefined(batchSize),
        now,
      }).pipe(
        Effect.provide(
          layerArrowFlightConfig({ resources: [...demo.setup.tables, ...demo.group.tables] }),
        ),
      );
    }),
  ).pipe(Command.withDescription("Write demo data for the bound tables, then exit"));
