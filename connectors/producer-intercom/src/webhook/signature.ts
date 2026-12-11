import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect } from "effect";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks `X-Hub-Signature`: `sha1=` and a hex HMAC-SHA1 of the raw body,
 * keyed with the app's client secret. Intercom sends no timestamp to check.
 */
export const verifySignature = (options: {
  readonly rawBody: Uint8Array;
  readonly signature: string | undefined;
  readonly secret: string;
}): Effect.Effect<void, ConnectorError> => {
  const expected = createHmac("sha1", options.secret).update(options.rawBody).digest();
  const provided = Buffer.from((options.signature ?? "").replace(/^sha1=/, ""), "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected)
    ? Effect.void
    : Effect.fail(new ConnectorError({ message: "Invalid Intercom webhook signature" }));
};
