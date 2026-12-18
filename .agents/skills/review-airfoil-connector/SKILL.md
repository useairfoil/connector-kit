---
name: review-airfoil-connector
description: >-
  Check what an existing Airfoil connector syncs and how good its code is. Use
  to find missing provider data, gaps in a table, or code that could be
  simpler.
---

# Review a connector

Don't change anything. Reading accounts with the keys in `.env` is fine. Ask
before any write, even on a test account.

## The provider

Read the connector's `AGENTS.md`. Check the client and config for the
API version, product, auth and scopes. Name the API areas and accounts you
review. Start with public docs and recorded responses.

Download sources with `curl`, not WebFetch, into your own scratchpad folder,
so reviews running at the same time don't overwrite each other.

Use the official spec, schema or object list. Check the reference index and
changelog for reads it misses. Note the source version or date. See
[where to look](references/providers.md).

Check lists under parent records, relations, history, exports and webhook
data. Check what a call does before you run it. A POST can read, and a GET can
start a job.

Ask what one row is. Count other reads of the same records once. An order and
an order item are different rows.

## What we write

Read the manifest and table schemas. Follow each read to the rows we write.
Check what backfill, changes and webhooks fetch, including child pages and
records we read again. For shared tables, check which objects go in.

Say what we store as its own rows, nest in another row, store in part, or
leave out. Check if a field holds the record, or just its ID or a summary. If
a resource only needs a table binding, call it a setup issue.

Check why we skip known resources, and if the reason is still true. Flag
reads that need another API version, product, scope or plan. When the test
account can't read something, use the docs or recorded responses. Suggest
important resources we could add with the right access, and say what testing
them needs.

## The code

How well the code uses Effect matters most. Compare the connector with the root
`AGENTS.md`, the template and the other connectors. Flag differences
without a good reason.

Read each file as the next person who has to maintain it. Look at the list of
what Effect and the connector's libraries offer, then look up only what you
have doubts about. For each piece, ask:

- Does Effect or a library we use already do this? Name it.
- Do we need it at all? Does it guard against a case that can't happen?
- Would a reader get the code wrong without this comment? Would a real bug
  get past us without this test? If not, flag it.

Also flag anything that breaks the root `AGENTS.md`, such as errors
without types, resources that aren't closed, or personal data in cassettes,
and a manifest that doesn't match `connector.ts`.

Name the biggest thing that could be removed or made simpler. If nothing can,
say what you checked and why it is fine.

## Report

Put the most useful gaps first. Link the provider read and our code. Mark each
finding as confirmed or a guess. Say which ones change stored rows or schema,
since those need approval. Say why the data matters and what could
make it hard to sync. Keep each important gap in the summary, even if we put it
off. If work followed the review, say what was added and what is still open.

For a full review, list the source sections and give a result for every read
or event, including aliases and exclusions. Check the list
against the source for missing or repeated entries. If any section, dataset or
access rule in this review is still open, call the review partial, and say
what would close it.
