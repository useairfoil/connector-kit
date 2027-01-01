import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { createHmac } from "node:crypto";

import { verifySignature } from "../src/webhook/signature";

const body =
  '{"type":"page.created","entity":{"id":"153104cd-477e-809d-8dc4-ff2d96ae3090","type":"page"}}';
const secret = "secret_verification_token";
const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

const verify = (overrides: { body?: string; secret?: string; signature?: string } = {}) =>
  verifySignature({
    rawBody: new TextEncoder().encode(overrides.body ?? body),
    signature: overrides.signature ?? signature,
    secret: overrides.secret ?? secret,
  }).pipe(Effect.match({ onFailure: (error) => error.message, onSuccess: () => "ok" }));

it.effect("checks the sha256 signature of the raw body", () =>
  Effect.gen(function* () {
    expect({
      valid: yield* verify(),
      otherBody: yield* verify({ body: `${body} ` }),
      otherSecret: yield* verify({ secret: "other" }),
      missing: yield* verify({ signature: "" }),
    }).toMatchInlineSnapshot(`
      {
        "missing": "Invalid Notion webhook signature",
        "otherBody": "Invalid Notion webhook signature",
        "otherSecret": "Invalid Notion webhook signature",
        "valid": "ok",
      }
    `);
  }),
);
