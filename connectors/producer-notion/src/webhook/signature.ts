import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect } from "effect";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks `X-Notion-Signature`: `sha256=` and a hex HMAC-SHA256 of the raw
 * body, keyed with the subscription's verification token. Notion sends no
 * timestamp to check.
 */
export const verifySignature = (options: {
  readonly rawBody: Uint8Array;
  readonly signature: string | undefined;
  readonly secret: string;
}): Effect.Effect<void, ConnectorError> => {
  const expected = createHmac("sha256", options.secret).update(options.rawBody).digest();
  const provided = Buffer.from((options.signature ?? "").replace(/^sha256=/, ""), "hex");
  return provided.length === expected.length && timingSafeEqual(provided, expected)
    ? Effect.void
    : Effect.fail(new ConnectorError({ message: "Invalid Notion webhook signature" }));
};
