import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { deleted, field, Id, Json, Optional, readAt, RefIds, StringMap, Time } from "./shared";

const RefList = Schema.Struct({
  has_more: Optional(Schema.Boolean),
  data: Schema.Array(Schema.Struct({ id: Id })),
});

/** A contact as the API returns it, without its lists. */
export const ContactApi = Schema.Struct({
  id: field(Schema.String, "Contact ID."),
  role: field(Schema.String, "`user` or `lead`."),
  external_id: field(Optional(Schema.String), "ID from the customer's own system."),
  workspace_id: field(Optional(Schema.String), "Workspace ID."),
  email: field(Optional(Schema.String), "Email."),
  email_domain: field(Optional(Schema.String), "Email domain."),
  email_verified: field(Optional(Schema.Boolean), "Whether the email is verified."),
  phone: field(Optional(Schema.String), "Phone number."),
  whatsapp_number: field(Optional(Schema.String), "WhatsApp number."),
  name: field(Optional(Schema.String), "Name."),
  owner_id: field(Optional(Id), "Admin in `admins` who owns the contact."),
  has_hard_bounced: field(Optional(Schema.Boolean), "Whether an email to it hard bounced."),
  marked_email_as_spam: field(Optional(Schema.Boolean), "Whether it marked an email as spam."),
  unsubscribed_from_emails: field(Optional(Schema.Boolean), "Whether it unsubscribed from email."),
  unsubscribed_from_sms: field(Optional(Schema.Boolean), "Whether it unsubscribed from SMS."),
  sms_consent: field(Optional(Schema.Boolean), "Whether it agreed to get SMS."),
  enabled_push_messaging: field(Optional(Schema.Boolean), "Whether push messages are on."),
  created_at: field(Time, "Created."),
  updated_at: field(Time, "Last changed."),
  signed_up_at: field(Optional(Time), "Signed up, for users."),
  last_seen_at: field(Optional(Time), "Last seen in the product."),
  last_replied_at: field(Optional(Time), "Last replied to a conversation."),
  last_contacted_at: field(Optional(Time), "Last contacted by a teammate."),
  last_email_opened_at: field(Optional(Time), "Last opened an email."),
  last_email_clicked_at: field(Optional(Time), "Last clicked a link in an email."),
  language_override: field(Optional(Schema.String), "Language set for Messenger."),
  browser: field(Optional(Schema.String), "Last browser."),
  browser_version: field(Optional(Schema.String), "Last browser version."),
  browser_language: field(Optional(Schema.String), "Last browser language."),
  os: field(Optional(Schema.String), "Last operating system."),
  android_app_name: field(Optional(Schema.String), "Android app name."),
  android_app_version: field(Optional(Schema.String), "Android app version."),
  android_device: field(Optional(Schema.String), "Android device."),
  android_os_version: field(Optional(Schema.String), "Android version."),
  android_sdk_version: field(Optional(Schema.String), "Android SDK version."),
  android_last_seen_at: field(Optional(Time), "Last seen on Android."),
  ios_app_name: field(Optional(Schema.String), "iOS app name."),
  ios_app_version: field(Optional(Schema.String), "iOS app version."),
  ios_device: field(Optional(Schema.String), "iOS device."),
  ios_os_version: field(Optional(Schema.String), "iOS version."),
  ios_sdk_version: field(Optional(Schema.String), "iOS SDK version."),
  ios_last_seen_at: field(Optional(Time), "Last seen on iOS."),
  avatar: field(Optional(Schema.String), "Avatar image URL."),
  custom_attributes: field(
    Optional(StringMap),
    "Custom attributes by name. Values that aren't text are JSON. Types are in `data_attributes`.",
  ),
  location: field(
    Optional(
      Schema.Struct({
        country: Optional(Schema.String),
        region: Optional(Schema.String),
        city: Optional(Schema.String),
        country_code: Optional(Schema.String),
        continent_code: Optional(Schema.String),
      }),
    ),
    "Last known location.",
  ),
  social_profiles: field(
    Optional(
      Schema.Struct({
        data: Schema.Array(
          Schema.Struct({ name: Optional(Schema.String), url: Optional(Schema.String) }),
        ),
      }),
    ),
    "Social profiles.",
  ),
  utm_campaign: field(Optional(Schema.String), "UTM campaign of the first visit."),
  utm_content: field(Optional(Schema.String), "UTM content of the first visit."),
  utm_medium: field(Optional(Schema.String), "UTM medium of the first visit."),
  utm_source: field(Optional(Schema.String), "UTM source of the first visit."),
  utm_term: field(Optional(Schema.String), "UTM term of the first visit."),
  referrer: field(Optional(Schema.String), "Page that referred the first visit."),
  merge_history: field(
    Optional(Json),
    "Contacts merged into this one, with their role and time, as JSON.",
  ),
});

/** The parts of a contact the API returns as short lists of references. */
export const ContactListsApi = Schema.Struct({
  id: Schema.String,
  tags: Optional(RefList),
  companies: Optional(RefList),
  opted_in_subscription_types: Optional(RefIds("data")),
  opted_out_subscription_types: Optional(RefIds("data")),
});

export const ContactSchema = Schema.Struct({
  ...ContactApi.fields,
  tag_ids: field(Schema.Array(Schema.String), "Tags in `tags`."),
  company_ids: field(Schema.Array(Schema.String), "Companies in `companies`."),
  opted_in_subscription_type_ids: field(
    Schema.Array(Schema.String),
    "Subscription types in `subscription_types` it opted in to.",
  ),
  opted_out_subscription_type_ids: field(
    Schema.Array(Schema.String),
    "Subscription types in `subscription_types` it opted out of.",
  ),
  _af_deleted: deleted,
})
  .annotate({
    description:
      "Contacts: users and leads. Archived, blocked, merged and deleted ones have `_af_deleted` set.",
  })
  .pipe(Iceberg.identifier("id"));

export const NoteApi = Schema.Struct({
  id: field(Schema.String, "Note ID."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  created_at: field(Time, "Created."),
  author: Optional(Schema.Struct({ id: Id })),
});

export const ContactNoteSchema = Schema.Struct({
  id: NoteApi.fields.id,
  contact_id: field(Schema.String, "Contact in `contacts`."),
  author_id: field(Optional(Schema.String), "Admin in `admins` who wrote it."),
  body: NoteApi.fields.body,
  created_at: NoteApi.fields.created_at,
  readAt: field(
    Schema.Date,
    "Time the connector read the contact's notes. A note with an older `readAt` than the newest for its contact was deleted.",
  ),
})
  .annotate({ description: "Notes teammates wrote on contacts." })
  .pipe(Iceberg.identifier("id"));

export const ContactSegmentSchema = Schema.Struct({
  key: field(Schema.String, "Segment ID and contact ID."),
  segment_id: field(Schema.String, "Segment in `segments`."),
  contact_id: field(Schema.String, "Contact in `contacts`."),
  readAt,
})
  .annotate({ description: "Which contacts are in which segment." })
  .pipe(Iceberg.identifier("key"));

export const ContactActivitySchema = Schema.Struct({
  id: field(Schema.String, "Activity ID."),
  event_type: field(
    Schema.String,
    "`contact.created`, `contact.role_updated`, `contact.deleted`, `contact.merged` or `contact.merge_failed`.",
  ),
  contact_id: field(Optional(Schema.String), "Contact in `contacts`."),
  external_id: field(Optional(Schema.String), "The contact's ID from the customer's system."),
  role: field(Optional(Schema.String), "The contact's role after the event."),
  merge_source_id: field(Optional(Schema.String), "Contact merged away, for merges."),
  merge_target_id: field(Optional(Schema.String), "Contact merged into, for merges."),
  failure_reason: field(Optional(Schema.String), "Why a merge failed."),
  created_at: field(Time, "When it happened."),
})
  .annotate({ description: "Contact events: created, role changed, merged and deleted." })
  .pipe(Iceberg.identifier("id"));

export const DataEventApi = Schema.Struct({
  event_name: field(Schema.String, "Event name."),
  created_at: field(Time, "When it happened."),
  metadata: field(Optional(StringMap), "Event metadata by name. Values that aren't text are JSON."),
});

export const DataEventSchema = Schema.Struct({
  id: field(Schema.String, "Event ID."),
  contact_id: field(Schema.String, "Contact in `contacts`."),
  ...DataEventApi.fields,
})
  .annotate({
    description: "Events the customer's product sent for contacts. The API lists only 90 days.",
  })
  .pipe(Iceberg.identifier("id"));

export const DeletedContactApi = Schema.Struct({
  id: Schema.String,
  status: Schema.String,
  updated_at: Time,
});
