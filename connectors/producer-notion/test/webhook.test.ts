import { expect, it } from "@effect/vitest";
import { Schema } from "effect";

import { deliveries, EventSchema } from "../src/webhook/route";

const event = (type: string, entity: { id: string; type: string }, data: unknown = {}) =>
  Schema.decodeUnknownSync(EventSchema)({
    id: "367cba44-b6f3-4c92-81e7-6a2e9659efd4",
    timestamp: "2024-12-05T23:55:34.285Z",
    workspace_id: "13950b26-c203-4f3b-b97d-93ec06319565",
    api_version: "2026-12-01",
    type,
    authors: [{ id: "c7c11cca-1d73-471d-9b6e-bdef51470190", type: "person" }],
    attempt_number: 1,
    entity,
    data,
  });

// Shapes from Notion's event types page.
const page = { id: "153104cd-477e-809d-8dc4-ff2d96ae3090", type: "page" };

it("sends each event to the tables that read it again", () => {
  expect({
    verification: deliveries(
      Schema.decodeUnknownSync(EventSchema)({
        verification_token: "secret_synthetic",
      }),
    ),
    created: deliveries(event("page.created", page)),
    properties: deliveries(
      event("page.properties_updated", page, { updated_properties: ["XGe%40"] }),
    ),
    deleted: deliveries(event("page.deleted", page)),
    comment: deliveries(
      event(
        "comment.created",
        { id: "153104cd-477e-80ca-8f75-001d9e2b6839", type: "comment" },
        { discussion_id: "9d6d26bd-2b1f-4a81-a62f-71e13cbdb99b", page_id: page.id },
      ),
    ),
    dataSource: deliveries(
      event("data_source.created", {
        id: "1a44be12-0953-4631-b498-9e5817518db8",
        type: "data_source",
      }),
    ),
    view: deliveries(
      event("view.updated", { id: "2f26ee68-df30-4251-aad4-8ddc420cba3d", type: "view" }),
    ),
    other: deliveries(
      event("file_upload.completed", {
        id: "9e0ae3a1-1e45-4c2c-9a0b-5b1e5c5a4e11",
        type: "file_upload",
      }),
    ),
  }).toMatchInlineSnapshot(`
    {
      "comment": [
        [
          "comments",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
      ],
      "created": [
        [
          "pages",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
        [
          "blocks",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
        [
          "page_markdown",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
      ],
      "dataSource": [
        [
          "data_sources",
          "1a44be12-0953-4631-b498-9e5817518db8",
        ],
        [
          "databases",
          "1a44be12-0953-4631-b498-9e5817518db8",
        ],
      ],
      "deleted": [
        [
          "pages",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
      ],
      "other": [],
      "properties": [
        [
          "pages",
          "153104cd-477e-809d-8dc4-ff2d96ae3090",
        ],
      ],
      "verification": [],
      "view": [
        [
          "views",
          "2f26ee68-df30-4251-aad4-8ddc420cba3d",
        ],
      ],
    }
  `);
});
