import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { BooleanMap, field, Json, Long, MergeFields, Optional, readAt, Timestamp } from "./shared";

const listId = field(Schema.String, "Audience in `lists`.");

export const ListFields = {
  id: field(Schema.String, "Audience ID."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  name: field(Schema.String, "Audience name."),
  contact: field(
    Schema.Struct({
      company: field(Optional(Schema.String), "Company."),
      address1: field(Optional(Schema.String), "Street address."),
      address2: field(Optional(Schema.String), "Second address line."),
      city: field(Optional(Schema.String), "City."),
      state: field(Optional(Schema.String), "State."),
      zip: field(Optional(Schema.String), "Postal code."),
      country: field(Optional(Schema.String), "Two-letter country code."),
      phone: field(Optional(Schema.String), "Phone."),
    }),
    "Contact details shown in campaign footers.",
  ),
  permission_reminder: field(Schema.String, "Text that reminds contacts why they get email."),
  use_archive_bar: field(Schema.Boolean, "Whether campaigns show the archive bar."),
  campaign_defaults: field(
    Schema.Struct({
      from_name: field(Optional(Schema.String), "Default from name."),
      from_email: field(Optional(Schema.String), "Default from email."),
      subject: field(Optional(Schema.String), "Default subject."),
      language: field(Optional(Schema.String), "Default language of forms."),
    }),
    "Default campaign settings.",
  ),
  notify_on_subscribe: field(Optional(Schema.String), "Email told about new subscribes."),
  notify_on_unsubscribe: field(Optional(Schema.String), "Email told about unsubscribes."),
  date_created: field(Timestamp, "Time the audience was created."),
  list_rating: field(Schema.Int, "Activity score, 0 to 5."),
  email_type_option: field(Schema.Boolean, "Whether contacts can pick HTML or plain text."),
  subscribe_url_short: field(Optional(Schema.String), "Short link to the signup form."),
  subscribe_url_long: field(Optional(Schema.String), "Full link to the signup form."),
  beamer_address: field(Optional(Schema.String), "Email Beamer address."),
  double_optin: field(Schema.Boolean, "Whether new contacts must confirm by email."),
  has_welcome: field(Schema.Boolean, "Whether a welcome automation is connected."),
  marketing_permissions: field(Schema.Boolean, "Whether GDPR marketing permissions are on."),
  stats: field(
    Schema.Struct({
      member_count: field(Schema.Int, "Subscribed contacts."),
      total_contacts: field(
        Schema.optional(Schema.Int),
        "Subscribed, unsubscribed and transactional contacts.",
      ),
      unsubscribe_count: field(Schema.Int, "Unsubscribed contacts."),
      cleaned_count: field(Schema.Int, "Cleaned contacts."),
      member_count_since_send: field(
        Schema.Int,
        "New subscribed contacts since the last campaign.",
      ),
      unsubscribe_count_since_send: field(Schema.Int, "Unsubscribes since the last campaign."),
      cleaned_count_since_send: field(Schema.Int, "Cleaned contacts since the last campaign."),
      campaign_count: field(Schema.Int, "Campaigns in any status for this audience."),
      campaign_last_sent: field(Timestamp, "Time the last campaign was sent."),
      merge_field_count: field(Schema.Int, "Number of merge fields."),
      avg_sub_rate: field(Schema.optional(Schema.Finite), "Average subscribes a month."),
      avg_unsub_rate: field(Schema.optional(Schema.Finite), "Average unsubscribes a month."),
      target_sub_rate: field(Schema.optional(Schema.Finite), "Subscribes a month needed to grow."),
      open_rate: field(Schema.optional(Schema.Finite), "Average open rate per campaign, 0 to 100."),
      click_rate: field(
        Schema.optional(Schema.Finite),
        "Average click rate per campaign, 0 to 100.",
      ),
      last_sub_date: field(Timestamp, "Time of the last subscribe."),
      last_unsub_date: field(Timestamp, "Time of the last unsubscribe."),
    }),
    "Audience stats. Mailchimp caches them for a few minutes.",
  ),
};

export const ListSchema = Schema.Struct({ ...ListFields, readAt })
  .annotate({ description: "Audiences (lists) and their stats." })
  .pipe(Iceberg.identifier("id"));

const location = {
  latitude: field(Schema.Finite, "Latitude."),
  longitude: field(Schema.Finite, "Longitude."),
  gmtoff: field(Schema.Int, "Hours from GMT."),
  dstoff: field(Schema.Int, "Daylight saving offset."),
  country_code: field(Schema.String, "Country code."),
  timezone: field(Schema.String, "Time zone."),
};

const lastNote = field(
  Optional(
    Schema.Struct({
      note_id: field(Long, "Note ID."),
      created_at: field(Timestamp, "Time the note was added."),
      created_by: field(Schema.String, "Author."),
      note: field(Schema.String, "Note text."),
    }),
  ),
  "Newest note on the contact.",
);

export const MemberFields = {
  id: field(Schema.String, "MD5 of the lowercase email. Unique inside the audience."),
  email_address: field(Schema.String, "Email."),
  unique_email_id: field(Schema.String, "ID of the email across all of Mailchimp."),
  contact_id: field(Optional(Schema.String), "Contact ID, which stays when the email changes."),
  full_name: field(Optional(Schema.String), "Full name."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  email_type: field(Schema.String, "Email format: `html` or `text`."),
  status: field(
    Schema.String,
    "Status: `subscribed`, `unsubscribed`, `cleaned`, `pending`, `transactional` or `archived`.",
  ),
  unsubscribe_reason: field(Optional(Schema.String), "Reason given for unsubscribing."),
  consents_to_one_to_one_messaging: field(
    Optional(Schema.Boolean),
    "Whether the contact agreed to one-to-one messages.",
  ),
  sms_phone_number: field(Optional(Schema.String), "SMS phone number."),
  sms_subscription_status: field(Optional(Schema.String), "SMS status, empty if none."),
  sms_subscription_last_updated: field(Schema.optional(Timestamp), "Time the SMS status changed."),
  merge_fields: field(MergeFields, "Merge field values by tag. Addresses are JSON."),
  interests: field(Schema.optional(BooleanMap), "Interest IDs and whether the contact has them."),
  stats: field(
    Schema.Struct({
      avg_open_rate: field(Schema.Finite, "Average open rate."),
      avg_click_rate: field(Schema.Finite, "Average click rate."),
      ecommerce_data: field(
        Schema.optional(
          Schema.Struct({
            total_revenue: field(Schema.Finite, "Revenue from the contact."),
            number_of_orders: field(Schema.Finite, "Orders by the contact."),
            currency_code: field(Optional(Schema.String), "Currency."),
          }),
        ),
        "Store stats, if the audience has a store.",
      ),
    }),
    "Open and click rates.",
  ),
  ip_signup: field(Optional(Schema.String), "IP the contact signed up from."),
  timestamp_signup: field(Timestamp, "Time the contact signed up."),
  ip_opt: field(Optional(Schema.String), "IP the contact confirmed from."),
  timestamp_opt: field(Timestamp, "Time the contact confirmed."),
  member_rating: field(Schema.Int, "Star rating, 1 to 5."),
  last_changed: field(Schema.DateFromString, "Time the contact last changed."),
  language: field(Optional(Schema.String), "Language."),
  vip: field(Schema.Boolean, "Whether the contact is a VIP."),
  email_client: field(Optional(Schema.String), "Email client."),
  location: field(
    Schema.Struct({ ...location, region: field(Optional(Schema.String), "Region.") }),
    "Location.",
  ),
  marketing_permissions: field(
    Schema.optional(
      Schema.Array(
        Schema.Struct({
          marketing_permission_id: field(Schema.String, "Permission ID."),
          text: field(Schema.String, "Permission text."),
          enabled: field(Schema.Boolean, "Whether the contact agreed."),
        }),
      ),
    ),
    "GDPR marketing permissions.",
  ),
  last_note: lastNote,
  source: field(Optional(Schema.String), "How the contact was added, such as `Admin Add`."),
  tags_count: field(Schema.Int, "Number of tags."),
  tags: field(
    Schema.Array(
      Schema.Struct({ id: field(Long, "Tag ID."), name: field(Schema.String, "Tag name.") }),
    ),
    "Tags, up to 50.",
  ),
  list_id: listId,
};

export const MemberSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and member ID."),
  ...MemberFields,
})
  .annotate({ description: "Contacts in each audience, in every status." })
  .pipe(Iceberg.identifier("key"));

export const MergeFieldFields = {
  merge_id: field(Long, "Merge field ID. Unique inside the audience."),
  tag: field(Schema.String, "Merge tag, such as `FNAME`."),
  name: field(Schema.String, "Name."),
  type: field(Schema.String, "Type, such as `text`, `address` or `birthday`."),
  required: field(Schema.Boolean, "Whether it is required."),
  default_value: field(Optional(Schema.String), "Default value."),
  public: field(Schema.Boolean, "Whether it shows on the signup form."),
  display_order: field(Schema.Int, "Order on the signup form."),
  options: field(Json, "Options for the type, such as choices or date format, as JSON."),
  help_text: field(Optional(Schema.String), "Help text on the form."),
  list_id: listId,
};

export const MergeFieldSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and merge field ID."),
  ...MergeFieldFields,
  readAt,
})
  .annotate({ description: "Merge fields (audience fields) of each audience." })
  .pipe(Iceberg.identifier("key"));

export const InterestCategoryFields = {
  id: field(Schema.String, "Interest category ID."),
  list_id: listId,
  title: field(Schema.String, "Title, often a question on the form."),
  display_order: field(Schema.Int, "Display order."),
  type: field(Schema.String, "How it shows: `checkboxes`, `dropdown`, `radio` or `hidden`."),
};

export const InterestCategorySchema = Schema.Struct({ ...InterestCategoryFields, readAt })
  .annotate({ description: "Interest categories (groups) of each audience." })
  .pipe(Iceberg.identifier("id"));

export const InterestFields = {
  id: field(Schema.String, "Interest ID, the key in `list_members.interests`."),
  category_id: field(Schema.String, "Category in `interest_categories`."),
  list_id: listId,
  name: field(Schema.String, "Name."),
  subscriber_count: field(
    Schema.NumberFromString.pipe(Schema.decodeTo(Schema.Int)),
    "Contacts with this interest.",
  ),
  display_order: field(Schema.Int, "Display order."),
};

export const InterestSchema = Schema.Struct({ ...InterestFields, readAt })
  .annotate({ description: "Interests (group names) in each interest category." })
  .pipe(Iceberg.identifier("id"));

export const SegmentFields = {
  id: field(Long, "Segment ID."),
  name: field(Schema.String, "Name."),
  member_count: field(Schema.Int, "Subscribed contacts in the segment."),
  type: field(Schema.String, "Type: `saved`, `static` (a tag) or `fuzzy`."),
  created_at: field(Timestamp, "Time the segment was created."),
  updated_at: field(Timestamp, "Time the segment changed."),
  options: field(Schema.optional(Json), "Match type and conditions, as JSON. Tags have none."),
  list_id: listId,
};

export const SegmentSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and segment ID."),
  ...SegmentFields,
  readAt,
})
  .annotate({ description: "Segments and tags of each audience." })
  .pipe(Iceberg.identifier("key"));

export const SegmentMemberFields = {
  id: field(Schema.String, "Member in `list_members`."),
  email_address: field(Schema.String, "Email."),
  status: field(Schema.String, "Member status."),
  list_id: listId,
};

export const SegmentMemberSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID, segment ID and member ID."),
  segment_id: field(Long, "Segment in `segments`."),
  ...SegmentMemberFields,
  readAt,
})
  .annotate({ description: "Which contacts are in each segment and tag." })
  .pipe(Iceberg.identifier("key"));

export const SignupFormFields = {
  list_id: listId,
  signup_form_url: field(Optional(Schema.String), "Link to the form."),
  header: field(Json, "Header text and image, as JSON."),
  contents: field(Json, "Messages of the form, as JSON."),
  styles: field(Json, "Styles, as JSON."),
};

export const SignupFormSchema = Schema.Struct({ ...SignupFormFields, readAt })
  .annotate({ description: "Hosted signup form of each audience." })
  .pipe(Iceberg.identifier("list_id"));

export const WebhookFields = {
  id: field(Schema.String, "Webhook ID."),
  url: field(Schema.String, "Webhook URL, without its query or fragment."),
  events: field(Json, "Events that call the webhook, as JSON."),
  sources: field(Json, "Sources that call the webhook (user, admin, API), as JSON."),
  list_id: listId,
};

export const WebhookSchema = Schema.Struct({ ...WebhookFields, readAt })
  .annotate({ description: "Webhooks of each audience." })
  .pipe(Iceberg.identifier("id"));

export const GrowthHistoryFields = {
  list_id: listId,
  month: field(Schema.String, "Month, as `YYYY-MM`."),
  subscribed: field(Schema.Int, "Subscribed contacts at the end of the month."),
  unsubscribed: field(Schema.Int, "New unsubscribes in the month."),
  reconfirm: field(Schema.Int, "New reconfirms in the month."),
  cleaned: field(Schema.Int, "New cleaned contacts in the month."),
  pending: field(Schema.Int, "Pending contacts in the month."),
  deleted: field(Schema.Int, "New deleted contacts in the month."),
  transactional: field(Schema.Int, "Transactional contacts."),
};

export const GrowthHistorySchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and month."),
  ...GrowthHistoryFields,
  readAt,
})
  .annotate({ description: "Audience growth by month." })
  .pipe(Iceberg.identifier("key"));

export const ListActivityFields = {
  day: field(Schema.String, "Day, as `YYYY-MM-DD`."),
  emails_sent: field(Schema.Int, "Emails sent."),
  unique_opens: field(Schema.Int, "Unique opens."),
  recipient_clicks: field(Schema.Int, "Clicks."),
  hard_bounce: field(Schema.Int, "Hard bounces."),
  soft_bounce: field(Schema.Int, "Soft bounces."),
  subs: field(Schema.Int, "Subscribes."),
  unsubs: field(Schema.Int, "Unsubscribes."),
  other_adds: field(Schema.Int, "Contacts added outside double opt-in, such as imports."),
  other_removes: field(Schema.Int, "Contacts removed outside unsubscribes, such as deletes."),
};

export const ListActivitySchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and day."),
  list_id: listId,
  ...ListActivityFields,
  readAt,
})
  .annotate({
    description: "Audience activity by day, for the last 180 days, without automations.",
  })
  .pipe(Iceberg.identifier("key"));

export const ListLocationFields = {
  country: field(Schema.String, "Country name."),
  cc: field(Schema.String, "Two-letter country code."),
  percent: field(Schema.Finite, "Share of contacts in the country."),
  total: field(Schema.Int, "Contacts in the country."),
};

export const ListLocationSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and country code."),
  list_id: listId,
  ...ListLocationFields,
  readAt,
})
  .annotate({ description: "Contacts of each audience by country." })
  .pipe(Iceberg.identifier("key"));

export const ListEmailClientFields = {
  client: field(Schema.String, "Email client name."),
  members: field(Schema.Int, "Subscribed contacts who used it."),
};

export const ListEmailClientSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and client name."),
  list_id: listId,
  ...ListEmailClientFields,
  readAt,
})
  .annotate({ description: "Top email clients of each audience." })
  .pipe(Iceberg.identifier("key"));

export const AbuseReportFields = {
  id: field(Long, "Abuse report ID."),
  campaign_id: field(Schema.String, "Campaign in `campaigns`."),
  list_id: listId,
  email_id: field(Schema.String, "Member in `list_members`."),
  email_address: field(Schema.String, "Email."),
  merge_fields: field(Schema.optional(MergeFields), "Merge field values by tag."),
  vip: field(Schema.Boolean, "Whether the contact is a VIP."),
  date: field(Timestamp, "Time of the report."),
};

export const AbuseReportSchema = Schema.Struct({
  key: field(Schema.String, "Audience ID and abuse report ID."),
  ...AbuseReportFields,
  readAt,
})
  .annotate({ description: "Spam complaints in each audience." })
  .pipe(Iceberg.identifier("key"));
