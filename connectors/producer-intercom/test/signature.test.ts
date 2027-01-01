import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { createHmac } from "node:crypto";

import { verifySignature } from "../src/webhook/signature";

const body = '{"type":"notification_event","topic":"ping","data":{"item":{}}}';
const secret = "client-secret";
const signature = `sha1=${createHmac("sha1", secret).update(body).digest("hex")}`;

const verify = (overrides: { body?: string; secret?: string; signature?: string } = {}) =>
  verifySignature({
    rawBody: new TextEncoder().encode(overrides.body ?? body),
    signature: overrides.signature ?? signature,
    secret: overrides.secret ?? secret,
  }).pipe(Effect.match({ onFailure: (error) => error.message, onSuccess: () => "ok" }));

it.effect("checks the sha1 signature of the raw body", () =>
  Effect.gen(function* () {
    expect({
      valid: yield* verify(),
      otherBody: yield* verify({ body: `${body} ` }),
      otherSecret: yield* verify({ secret: "other" }),
      missing: yield* verify({ signature: "" }),
    }).toMatchInlineSnapshot(`
      {
        "missing": "Invalid Intercom webhook signature",
        "otherBody": "Invalid Intercom webhook signature",
        "otherSecret": "Invalid Intercom webhook signature",
        "valid": "ok",
      }
    `);
  }),
);
