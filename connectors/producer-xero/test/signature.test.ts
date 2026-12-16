import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { verifySignature } from "../src/webhook/signature";

// Xero's "intent to receive" body. The signature was made with openssl.
const key = "test-webhook-key";
const rawBody = new TextEncoder().encode(
  '{"events":[],"lastEventSequence":0,"firstEventSequence":0,"entropy":"S0m3r4Nd0mt3xt"}',
);
const signature = "qAYGQdoiCV3g0uAzbvP5M/6dDgNoDUK8EQfOLs1aIws=";

const check = (header: string | undefined, body = rawBody) =>
  verifySignature({ rawBody: body, header, key }).pipe(
    Effect.match({
      onFailure: (error) => error.message,
      onSuccess: () => "ok",
    }),
  );

describe("webhook signature", () => {
  it.effect("accepts a signed body and rejects everything else", () =>
    Effect.gen(function* () {
      expect({
        signed: yield* check(signature),
        otherBody: yield* check(signature, new TextEncoder().encode("{}")),
        missing: yield* check(undefined),
        short: yield* check(signature.slice(0, -4)),
      }).toMatchInlineSnapshot(`
        {
          "missing": "Invalid Xero webhook signature",
          "otherBody": "Invalid Xero webhook signature",
          "short": "Invalid Xero webhook signature",
          "signed": "ok",
        }
      `);
    }),
  );
});
