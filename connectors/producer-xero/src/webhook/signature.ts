import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect } from "effect";
import { createHmac, timingSafeEqual } from "node:crypto";

/** `x-xero-signature` is the base64 HMAC-SHA256 of the raw body. */
export const verifySignature = (options: {
  readonly rawBody: Uint8Array;
  readonly header: string | undefined;
  readonly key: string;
}): Effect.Effect<void, ConnectorError> => {
  const expected = createHmac("sha256", options.key).update(options.rawBody).digest();
  const provided = Buffer.from(options.header ?? "", "base64");
  return provided.length === expected.length && timingSafeEqual(provided, expected)
    ? Effect.void
    : Effect.fail(new ConnectorError({ message: "Invalid Xero webhook signature" }));
};
