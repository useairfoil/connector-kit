import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect } from "effect";
import { createHmac, timingSafeEqual } from "node:crypto";

// Checks the raw body, not parsed JSON. A missing header fails like a bad one.
export const verifySignature = (options: {
  readonly rawBody: Uint8Array;
  readonly header: string | undefined;
  readonly secret: string;
}): Effect.Effect<void, ConnectorError> => {
  const expected = createHmac("sha256", options.secret).update(options.rawBody).digest();
  const provided = Buffer.from(options.header ?? "", "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected)
    ? Effect.void
    : Effect.fail(new ConnectorError({ message: "Invalid Template webhook signature" }));
};
