import { Effect, Option } from "effect";

import type { AmplitudeClientService } from "../src/client/client";

import { AmplitudeClient, AmplitudeConnector } from "../src/index";

/** The connector, with a client no test calls. */
export const makeConnector = () =>
  Effect.gen(function* () {
    const unused = Effect.die("not called");
    const client: AmplitudeClientService = {
      projectId: 1000001,
      json: () => unused,
      text: () => unused,
      export: () => unused,
    };
    const connector = yield* AmplitudeConnector.make({
      startDate: Option.none(),
      groupTypes: Option.none(),
      cohortIds: Option.none(),
    }).pipe(Effect.provideService(AmplitudeClient.AmplitudeClient, client));
    return {
      connector,
      resource: (name: string) => connector.resources.find((resource) => resource.name === name),
    };
  });
