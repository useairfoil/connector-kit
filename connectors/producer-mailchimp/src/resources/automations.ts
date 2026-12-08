import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  AutomationEmailFields,
  AutomationEmailSchema,
  AutomationFields,
  AutomationQueueFields,
  AutomationQueueSchema,
  AutomationSchema,
  RemovedSubscriberFields,
  RemovedSubscriberSchema,
} from "../schemas/automations";
import { daily, forEachParent, type ResourceContext, snapshot } from "./shared";

const AutomationApiSchema = Schema.Struct(AutomationFields);
const AutomationEmailApiSchema = Schema.Struct(AutomationEmailFields);

const automations = ({ client }: ResourceContext) =>
  client.list(AutomationApiSchema, "/automations", { items: "automations" });

const automationIds = (context: ResourceContext) =>
  automations(context).pipe(Effect.map((items) => items.map((item) => item.id)));

const automationEmails = (context: ResourceContext) =>
  forEachParent(automationIds(context), (workflowId) =>
    context.client.list(AutomationEmailApiSchema, `/automations/${workflowId}/emails`, {
      items: "emails",
    }),
  );

export const makeAutomations = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "automations",
    rowSchema: AutomationSchema,
    version: "readAt",
    ...(yield* snapshot(automations(context))),
  });
});

export const makeAutomationEmails = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "automation_emails",
    rowSchema: AutomationEmailSchema,
    version: "readAt",
    ...(yield* snapshot(automationEmails(context))),
  });
});

export const makeAutomationQueue = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(automationEmails(context), (email) =>
    context.client.list(
      Schema.Struct(AutomationQueueFields),
      `/automations/${email.workflow_id}/emails/${email.id}/queue`,
      { items: "queue" },
    ),
  ).pipe(
    Effect.map((items) => items.map((item) => ({ key: `${item.email_id}:${item.id}`, ...item }))),
  );
  return Resource.entity({
    name: "automation_queue",
    rowSchema: AutomationQueueSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeRemovedSubscribers = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(automationIds(context), (workflowId) =>
    context.client.list(
      Schema.Struct(RemovedSubscriberFields),
      `/automations/${workflowId}/removed-subscribers`,
      { items: "subscribers" },
    ),
  ).pipe(
    Effect.map((items) =>
      items.map((item) => ({ key: `${item.workflow_id}:${item.id}`, ...item })),
    ),
  );
  return Resource.entity({
    name: "automation_removed_subscribers",
    rowSchema: RemovedSubscriberSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});
