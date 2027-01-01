---
name: build-airfoil-connector
description: >-
  Plan and build a new Airfoil producer connector, such as Stripe, GitHub or
  HubSpot. Use for new connectors only, not for changes to existing connectors
  or Connector Kit.
---

# New connector

Plan first, unless the brief is already approved.

## Plan

Read `packages/connector-kit` and `templates/producer-template`. Then research
the provider in its official docs: API, auth, webhooks, rate limits and recent
changes. Find resources in the official spec or object list, not just the
guides. See
[where to look](../review-airfoil-connector/references/providers.md). Link
your sources in the brief.

Write the brief in `rfc/<provider>-connector-brief.md` from
[references/design.md](references/design.md), and show it in the chat. It says:

- what we sync now, and what comes later
- the auth and scopes
- where we poll, use webhooks, or both
- if one connector can read many accounts
- what personal data we keep
- any API limit that can leave data out
- anything Connector Kit is missing

For each open question, give your recommendation and why. Wait for approval
of the scope, the auth and the `Later` list before you write code.

## Build

Build only what the brief says. Check the API version, scopes and webhook
events again first, since they may have changed. Start from the template. It is
small, so before each part, see how all the connectors in `connectors/` do it
and follow the common way. If they differ, follow the newest and tell the user.
See [references/code.md](references/code.md).

Get one resource fully working before the rest. Then add the demo, and a short
`README.md` and `AGENTS.md` like the other connectors have.

Check each fact you write, in the brief, code, comments or docs, against the
code, the docs or real behavior. Don't write it from memory.

Things you can't see in the code:

- Rows must match the Iceberg types: `Date` for `timestamptz`, `bigint` for
  `long`, `ReadonlyMap` for `map`. Extra fields fail. See
  `packages/connector-kit/src/ingestor/arrow.ts` for the rest.
- One bad row stops its resource. It tries again every 5 minutes.
- Call APIs with Effect `HttpClient`, so VCR can record them. Use a provider
  SDK only when it does signing or a protocol we shouldn't maintain.
- If reading everything is slow or expensive, and the API can't give only
  changed records, read once a day, not on every poll.
- Add a signature test if there are webhooks.
- If Connector Kit needs a change, explain it and ask first.
- Don't name other data platforms in code or docs.

Never ask for secrets in chat. If you need access, ask right away with the
steps, env var names and cost. Do the rest while you wait. Without credentials,
keep the API tests and give the command to record them later.

## Effect and libraries

We judge code mostly by how well it uses Effect. Other agents copy our code,
so hand-written code that Effect or a library already has spreads to every
connector.

Know your tools before you write code, but don't read all of them:

1. Look at Effect first: its list of modules and the guides that come with it.
   Learn where things are, not every API.
2. Then look at each library you plan to use: what it exports and its types.
   Use a library only for what Effect doesn't do.
3. While you write each piece, ask: does Effect do this? Does the library? Do
   we need it at all? Look up only that piece. Write it by hand only when you
   can say why.

If subagents do the work, do this once and give them a short summary.

Follow the service, layer and error style of the other connectors. No
`async`/`await` or `throw`. Decode outside data with `Schema`, then trust your
own typed code.

## Keep it lean

Write code a careful person would be happy to maintain.

- Keep code, a type, a comment or a test only if removing it loses something.
- Copy something from another connector only when its reason fits here.
- Handle what the provider really does. Don't guard against cases that can't
  happen or don't matter.
- Keep a comment only if a reader would get the code wrong without it.
- Keep a test only if it catches a real bug no other test catches.

## Finish

Run the checks from the root `AGENTS.md`. If you have access, also run it for
real: a backfill, then changes, then changes again with nothing new. Some bugs
only show up on a real account.

Then read all of it as a reviewer would, and remove what isn't needed. If
subagents built or reviewed it, you still do this yourself.

Report what passed, what still needs credentials, and what you removed in this
last read, or why nothing could go.
