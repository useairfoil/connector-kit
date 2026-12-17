import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Base, field, Num, Optional, readAt } from "./shared";

export const DeviceFields = {
  ...Base,
  enrollment_status: field(
    Optional(Schema.String),
    "The MDM enrollment status: ENROLLED, UNENROLLED, WAITING_FOR_CONNECTION, ERROR, etc.",
  ),
  is_encrypted: field(
    Optional(Schema.Boolean),
    "Whether the device's disk is encrypted (FileVault on macOS, BitLocker on Windows).",
  ),
  is_managed: field(Optional(Schema.Boolean), "Whether the device is managed via MDM."),
  last_checkin_at: field(
    Optional(Schema.String),
    "When the Rippling agent last checked in from this device.",
  ),
  last_mdm_sync_at: field(Optional(Schema.String), "When the device last synced with MDM."),
  lifecycle_state: field(
    Optional(Schema.String),
    "The device lifecycle state (e.g. ACTIVE, READY, LOCKED, LOST, DECOMMISSIONED).",
  ),
  mdm_provider: field(
    Optional(Schema.String),
    "MDM provider, such as `RIPPLING`, `JAMFCLOUD` or `INTUNE`. Null when not managed.",
  ),
  model: field(
    Optional(Schema.String),
    "The device hardware model identifier as reported by MDM (e.g. 'MacBookPro18,3', 'iPhone15,2').",
  ),
  os_name: field(Optional(Schema.String), "The device operating system name."),
  os_version: field(Optional(Schema.String), "The device operating system version."),
  pending_actions_id: field(
    Optional(Schema.Array(Schema.String)),
    "The IDs of actions currently queued against the device (not yet completed).",
  ),
  platform: field(
    Optional(Schema.String),
    "The OS platform the device runs: MACOS, WINDOWS, IOS, or IPADOS.",
  ),
  serial_number: field(Optional(Schema.String), "The device's hardware serial number."),
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker this device is currently assigned to. Null if unassigned.",
  ),
};

export const DeviceSchema = Schema.Struct(DeviceFields)
  .annotate({ description: "Devices that Rippling IT manages." })
  .pipe(Iceberg.identifier("id"));

export const DeviceOrderFields = {
  ...Base,
  cancel_requested: field(
    Optional(Schema.Boolean),
    "True when a cancellation has been requested but not yet completed.",
  ),
  completed_at: field(
    Optional(Schema.String),
    "When the order reached a terminal state (COMPLETED, FAILED, or CANCELED).",
  ),
  order_type: field(
    Optional(Schema.String),
    "Kind of order, such as `New Device Order` or `Warehouse Return`.",
  ),
  requested_by_id: field(
    Optional(Schema.String),
    "The ID of the role that requested the order (often an IT admin). Null if system-created.",
  ),
  status: field(
    Optional(Schema.String),
    "The order lifecycle state (InventoryFlowState): CREATED, RUNNING, COMPLETED, FAILED, CANCELING, CANCELED.",
  ),
  warehouse_provider: field(
    Optional(Schema.String),
    "The warehouse / vendor provider servicing the order (e.g. CDW, INGRAMMICRO, TD_SYNNEX, GROWRK).",
  ),
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker the order is for (the recipient). Null if unassigned.",
  ),
};

export const DeviceOrderSchema = Schema.Struct(DeviceOrderFields)
  .annotate({ description: "Device orders and returns." })
  .pipe(Iceberg.identifier("id"));

export const SoftwareDeploymentFields = {
  ...Base,
  software_id: field(Optional(Schema.String), "The ID of the software to deploy."),
  active_group_type: field(Optional(Schema.String), "Type of group targeting: 'Role' or 'Device'."),
  group_id: field(
    Optional(Schema.String),
    "Group ID for role-based targeting. Required if active_group_type is 'Role'. Must be null if 'Device'.",
  ),
  is_report_syncing_in_progress: field(
    Optional(Schema.Boolean),
    "Whether installation report syncing is in progress. When true, deployment status may be temporarily inconsistent.",
  ),
  ma_device_group_id: field(
    Optional(Schema.String),
    "Device group ID for device-based targeting. Required if active_group_type is 'Device'. Must be null if 'Role'.",
  ),
};

export const SoftwareDeploymentSchema = Schema.Struct({ ...SoftwareDeploymentFields, readAt })
  .annotate({ description: "Software deployments to groups or devices." })
  .pipe(Iceberg.identifier("id"));

export const AppUserFields = {
  ...Base,
  app_display_name: field(Optional(Schema.String), "App name, such as `Slack`."),
  app_handle: field(
    Optional(Schema.String),
    "Machine-readable identifier for the third-party app (e.g. 'slack', 'jira', 'asana'). Stable across the App Shop catalog.",
  ),
  external_email: field(Optional(Schema.String), "Email in the app, if known."),
  external_username: field(
    Optional(Schema.String),
    "The user's display name in the third-party app, if known. Null when the app does not surface a separate username.",
  ),
  match_state: field(
    Optional(Schema.String),
    "Whether this third-party account has been matched to a Rippling worker.",
  ),
  push_state: field(
    Optional(Schema.String),
    "Provisioning lifecycle state of this account in the third-party app.",
  ),
  spoke_user_identifier: field(
    Optional(Schema.String),
    "Account ID in the app: an email, username or app user ID.",
  ),
  worker_id: field(
    Optional(Schema.String),
    "ID of the Rippling worker associated with this external app account.",
  ),
};

export const AppUserSchema = Schema.Struct(AppUserFields)
  .annotate({ description: "Accounts in third-party apps, matched to workers." })
  .pipe(Iceberg.identifier("id"));

export const ActivityLogFields = {
  ...Base,
  actor_type: field(
    Optional(Schema.String),
    "Who did it: `WORKER`, `SYSTEM`, `EXTERNAL`, `PARTNER`, `PROXY` (Rippling staff) and more.",
  ),
  event_type: field(
    Optional(Schema.String),
    "The open UPPER_SNAKE_CASE Activity Log code, such as USER_LOGIN_SUCCESS. New codes can appear over time.",
  ),
  occurred_at: field(
    Optional(Schema.String),
    "Time the activity happened. `created_at` is when it was logged.",
  ),
  reason: field(
    Optional(
      Schema.Struct({
        code: field(
          Optional(Schema.String),
          "The machine-readable reason code recorded for the event. Null when no reason was recorded.",
        ),
        message: field(
          Optional(Schema.String),
          "The human-readable meaning of the reason code. Null when no reason was recorded.",
        ),
      }),
    ),
    "Why the activity occurred. Null when no reason was recorded.",
  ),
  request_context: field(
    Optional(
      Schema.Struct({
        accuracy_radius: field(
          Optional(Num),
          "Accuracy of the IP location, in km. Needs the sensitive data scope.",
        ),
        browser: field(
          Optional(Schema.String),
          "The browser family parsed from the request user agent. Returned with the activity-log.read scope. Null when unavailable.",
        ),
        city: field(Optional(Schema.String), "City from the IP. Needs the sensitive data scope."),
        country: field(
          Optional(Schema.String),
          "Country from the IP. Needs the sensitive data scope.",
        ),
        device: field(
          Optional(Schema.String),
          "The device family parsed from the request user agent. Returned with the activity-log.read scope. Null when unavailable.",
        ),
        ip_address: field(
          Optional(Schema.String),
          "The IPv4 or IPv6 address associated with the request. Null without the activity-log.sensitive-data.read scope.",
        ),
        latitude: field(Optional(Num), "Latitude from the IP. Needs the sensitive data scope."),
        longitude: field(Optional(Num), "Longitude from the IP. Needs the sensitive data scope."),
        operating_system: field(Optional(Schema.String), "Operating system from the user agent."),
        state: field(
          Optional(Schema.String),
          "State or region from the IP. Needs the sensitive data scope.",
        ),
      }),
    ),
    "Request and approximate location details captured for the activity. Null for non-request events.",
  ),
  source_app_handle: field(
    Optional(Schema.String),
    "Handle of the app the activity is about, as in `app_users`.",
  ),
  status: field(Optional(Schema.String), "`SUCCESS` or `FAILURE`."),
  targets: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(
            Optional(Schema.String),
            "ID of the affected record. For `WORKER`, `DEVICE`, `GROUP` and `SPOKE_USER` it is a worker, device, supergroup or app user ID.",
          ),
          type: field(
            Optional(Schema.String),
            "Kind of record, such as `WORKER`, `DEVICE`, `GROUP` or `SPOKE_USER`.",
          ),
        }),
      ),
    ),
    "The resources affected by the activity. Empty when no targets were recorded.",
  ),
  worker_id: field(
    Optional(Schema.String),
    "The Platform worker ID from GET /workers/{id}/ when the actor is a worker. Null when the actor is not a worker.",
  ),
};

export const ActivityLogSchema = Schema.Struct(ActivityLogFields)
  .annotate({ description: "Activity log events, such as sign-ins and changes." })
  .pipe(Iceberg.identifier("id"));
