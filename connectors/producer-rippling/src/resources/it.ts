import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  ActivityLogSchema,
  AppUserSchema,
  DeviceOrderSchema,
  DeviceSchema,
  SoftwareDeploymentFields,
  SoftwareDeploymentSchema,
} from "../schemas/it";
import { type ResourceContext, snapshot, sorted } from "./shared";

export const makeDevices = (context: ResourceContext) =>
  Resource.entity({
    name: "devices",
    rowSchema: DeviceSchema,
    version: "updated_at",
    ...sorted(context, DeviceSchema, "/devices/"),
  });

export const makeDeviceOrders = (context: ResourceContext) =>
  Resource.entity({
    name: "device_orders",
    rowSchema: DeviceOrderSchema,
    version: "updated_at",
    ...sorted(context, DeviceOrderSchema, "/device-orders/"),
  });

export const makeSoftwareDeployments = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "software_deployments",
    rowSchema: SoftwareDeploymentSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(SoftwareDeploymentFields), "/software-deployments/"),
    )),
  });
});

export const makeAppUsers = (context: ResourceContext) =>
  Resource.entity({
    name: "app_users",
    rowSchema: AppUserSchema,
    version: "updated_at",
    ...sorted(context, AppUserSchema, "/app-users/"),
  });

export const makeActivityLog = (context: ResourceContext) =>
  Resource.entity({
    name: "activity_log",
    rowSchema: ActivityLogSchema,
    version: "updated_at",
    ...sorted(context, ActivityLogSchema, "/activity-log/"),
  });
