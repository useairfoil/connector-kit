import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

const campaignId = field(Schema.String, "Campaign in `campaigns`.");

const ecommerce = Schema.Struct({
  total_orders: field(Schema.Int, "Orders from the campaign."),
  total_spent: field(Schema.Finite, "Sum of order totals."),
  total_revenue: field(Schema.Finite, "Order totals less shipping and tax."),
  currency_code: field(Schema.optional(Schema.String), "Currency."),
});

const deliveryStatus = field(
  Schema.optional(
    Schema.Struct({
      enabled: field(Schema.Boolean, "Whether delivery status is on."),
      can_cancel: field(Schema.optional(Schema.Boolean), "Whether the send can be canceled."),
      status: field(Schema.optional(Schema.String), "Delivery state, such as `delivered`."),
      emails_sent: field(Schema.optional(Schema.Int), "Emails confirmed sent."),
      emails_canceled: field(Schema.optional(Schema.Int), "Emails canceled."),
    }),
  ),
  "Delivery progress.",
);

export const CampaignFields = {
  id: field(Schema.String, "Campaign ID."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  parent_campaign_id: field(Optional(Schema.String), "Parent campaign, for RSS and A/B children."),
  type: field(Schema.String, "Type: `regular`, `plaintext`, `absplit`, `rss` or `variate`."),
  create_time: field(Timestamp, "Time the campaign was created."),
  archive_url: field(Optional(Schema.String), "Link to the web version."),
  long_archive_url: field(Optional(Schema.String), "Full link to the web version."),
  status: field(Schema.String, "Status, such as `save`, `schedule`, `sending` or `sent`."),
  emails_sent: field(Schema.Int, "Emails sent."),
  send_time: field(Timestamp, "Time the campaign was sent."),
  content_type: field(
    Schema.String,
    "How the content is made: `template`, `html`, `url` or `multichannel`.",
  ),
  resendable: field(Schema.optional(Schema.Boolean), "Whether it can be resent to non-openers."),
  recipients: field(
    Schema.Struct({
      list_id: field(Optional(Schema.String), "Audience in `lists`."),
      list_is_active: field(Schema.optional(Schema.Boolean), "Whether the audience still exists."),
      list_name: field(Optional(Schema.String), "Audience name."),
      segment_text: field(Optional(Schema.String), "Description of the segment used."),
      recipient_count: field(Schema.optional(Schema.Int), "Recipients."),
      segment_opts: field(Schema.optional(Json), "Segment options, as JSON."),
    }),
    "Audience and segment the campaign goes to.",
  ),
  settings: field(
    Schema.Struct({
      subject_line: field(Optional(Schema.String), "Subject."),
      preview_text: field(Optional(Schema.String), "Preview text."),
      title: field(Optional(Schema.String), "Internal title."),
      from_name: field(Optional(Schema.String), "From name."),
      reply_to: field(Optional(Schema.String), "Reply-to email."),
      to_name: field(Optional(Schema.String), "To name, often a merge tag."),
      folder_id: field(Optional(Schema.String), "Folder in `campaign_folders`."),
      template_id: field(Optional(Long), "Template in `templates`."),
      authenticate: field(Schema.optional(Schema.Boolean), "Whether Mailchimp authenticated it."),
      auto_footer: field(Schema.optional(Schema.Boolean), "Whether the default footer is added."),
      inline_css: field(Schema.optional(Schema.Boolean), "Whether CSS is inlined."),
      timewarp: field(
        Schema.optional(Schema.Boolean),
        "Whether it sends by each contact's time zone.",
      ),
      drag_and_drop: field(
        Schema.optional(Schema.Boolean),
        "Whether it uses the drag-and-drop editor.",
      ),
    }),
    "Subject, sender and other settings.",
  ),
  tracking: field(Schema.optional(Json), "Tracking options, as JSON."),
  variate_settings: field(Schema.optional(Json), "A/B test settings, as JSON."),
  rss_opts: field(Schema.optional(Json), "RSS options, as JSON."),
  ab_split_opts: field(Schema.optional(Json), "Old A/B split options, as JSON."),
  social_card: field(Schema.optional(Json), "Social preview, as JSON."),
  report_summary: field(
    Schema.optional(
      Schema.Struct({
        opens: field(Schema.Int, "Opens."),
        unique_opens: field(Schema.Int, "Unique opens."),
        open_rate: field(Schema.Finite, "Unique opens over deliveries."),
        clicks: field(Schema.Int, "Clicks."),
        subscriber_clicks: field(Schema.Int, "Unique clickers."),
        click_rate: field(Schema.Finite, "Unique clicks over deliveries."),
        ecommerce: field(Schema.optional(ecommerce), "Store results."),
      }),
    ),
    "Report summary, for sent campaigns.",
  ),
  delivery_status: deliveryStatus,
};

export const CampaignSchema = Schema.Struct({ ...CampaignFields, readAt })
  .annotate({ description: "Email campaigns in every status." })
  .pipe(Iceberg.identifier("id"));

export const CampaignFolderFields = {
  id: field(Schema.String, "Folder ID."),
  name: field(Schema.String, "Name."),
  count: field(Schema.Int, "Campaigns in the folder."),
};

export const CampaignFolderSchema = Schema.Struct({ ...CampaignFolderFields, readAt })
  .annotate({ description: "Campaign folders." })
  .pipe(Iceberg.identifier("id"));

export const CampaignFeedbackFields = {
  feedback_id: field(Long, "Feedback ID."),
  parent_id: field(Optional(Long), "Feedback this replies to."),
  block_id: field(Optional(Long), "Content block it is about."),
  message: field(Schema.String, "Message."),
  is_complete: field(Schema.Boolean, "Whether it is resolved."),
  created_by: field(Optional(Schema.String), "Login name of the author."),
  created_at: field(Timestamp, "Time it was added."),
  updated_at: field(Timestamp, "Time it changed."),
  source: field(Optional(Schema.String), "Where it was added, such as `web` or `email`."),
  campaign_id: campaignId,
};

export const CampaignFeedbackSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and feedback ID."),
  ...CampaignFeedbackFields,
  readAt,
})
  .annotate({ description: "Review comments on campaigns." })
  .pipe(Iceberg.identifier("key"));

const abStats = Schema.Struct({
  bounces: field(Schema.Int, "Bounces."),
  abuse_reports: field(Schema.Int, "Spam complaints."),
  unsubs: field(Schema.Int, "Unsubscribes."),
  recipient_clicks: field(Schema.Int, "Clicks."),
  forwards: field(Schema.Int, "Forwards."),
  forwards_opens: field(Schema.Int, "Opens from forwards."),
  opens: field(Schema.Int, "Opens."),
  last_open: field(Schema.optional(Timestamp), "Time of the last open."),
  unique_opens: field(Schema.Int, "Unique opens."),
});

export const CampaignReportFields = {
  id: field(Schema.String, "Campaign in `campaigns`."),
  campaign_title: field(Optional(Schema.String), "Campaign title."),
  type: field(Schema.String, "Campaign type."),
  list_id: field(Optional(Schema.String), "Audience in `lists`."),
  list_is_active: field(Schema.Boolean, "Whether the audience still exists."),
  list_name: field(Optional(Schema.String), "Audience name."),
  subject_line: field(Optional(Schema.String), "Subject."),
  preview_text: field(Optional(Schema.String), "Preview text."),
  emails_sent: field(Schema.Int, "Emails sent."),
  abuse_reports: field(Schema.Int, "Spam complaints."),
  unsubscribed: field(Schema.Int, "Unsubscribes."),
  send_time: field(Timestamp, "Time the campaign was sent."),
  rss_last_send: field(Schema.optional(Timestamp), "Time of the last RSS send."),
  bounces: field(
    Schema.Struct({
      hard_bounces: field(Schema.Int, "Hard bounces."),
      soft_bounces: field(Schema.Int, "Soft bounces."),
      syntax_errors: field(Schema.Int, "Addresses that failed for their syntax."),
    }),
    "Bounces.",
  ),
  forwards: field(
    Schema.Struct({
      forwards_count: field(Schema.Int, "Forwards."),
      forwards_opens: field(Schema.Int, "Opens from forwards."),
    }),
    "Forwards.",
  ),
  opens: field(
    Schema.Struct({
      opens_total: field(Schema.Int, "Opens."),
      proxy_excluded_opens: field(
        Schema.optional(Schema.Int),
        "Opens without proxy (machine) opens.",
      ),
      unique_opens: field(Schema.Int, "Unique opens."),
      proxy_excluded_unique_opens: field(
        Schema.optional(Schema.Int),
        "Unique opens without proxy opens.",
      ),
      open_rate: field(Schema.Finite, "Unique opens over deliveries."),
      proxy_excluded_open_rate: field(
        Schema.optional(Schema.Finite),
        "Open rate without proxy opens.",
      ),
      last_open: field(Timestamp, "Time of the last open."),
    }),
    "Opens.",
  ),
  clicks: field(
    Schema.Struct({
      clicks_total: field(Schema.Int, "Clicks."),
      unique_clicks: field(Schema.Int, "Unique link clicks."),
      unique_subscriber_clicks: field(Schema.Int, "Contacts who clicked."),
      click_rate: field(Schema.Finite, "Unique clicks over deliveries."),
      last_click: field(Timestamp, "Time of the last click."),
    }),
    "Clicks.",
  ),
  industry_stats: field(
    Schema.optional(
      Schema.Struct({
        type: field(Schema.String, "Industry."),
        open_rate: field(Schema.Finite, "Industry open rate."),
        click_rate: field(Schema.Finite, "Industry click rate."),
        bounce_rate: field(Schema.Finite, "Industry bounce rate."),
        unopen_rate: field(Schema.Finite, "Industry unopened rate."),
        unsub_rate: field(Schema.Finite, "Industry unsubscribe rate."),
        abuse_rate: field(Schema.Finite, "Industry spam complaint rate."),
      }),
    ),
    "Average results for the account's industry.",
  ),
  list_stats: field(
    Schema.optional(
      Schema.Struct({
        sub_rate: field(Schema.Finite, "Average subscribes a month."),
        unsub_rate: field(Schema.Finite, "Average unsubscribes a month."),
        open_rate: field(Schema.Finite, "Average open rate, 0 to 100."),
        proxy_excluded_open_rate: field(
          Schema.optional(Schema.Finite),
          "Open rate without proxy opens.",
        ),
        click_rate: field(Schema.Finite, "Average click rate, 0 to 100."),
      }),
    ),
    "Average results for the audience.",
  ),
  ab_split: field(
    Schema.optional(
      Schema.Struct({ a: field(abStats, "Group A."), b: field(abStats, "Group B.") }),
    ),
    "Results of each group of an old A/B split campaign.",
  ),
  timewarp: field(Schema.optional(Json), "Results by time zone group for Timewarp sends, as JSON."),
  timeseries: field(Schema.optional(Json), "Hourly results for the first 24 hours, as JSON."),
  ecommerce: field(Schema.optional(ecommerce), "Store results."),
  delivery_status: deliveryStatus,
};

export const CampaignReportSchema = Schema.Struct({ ...CampaignReportFields, readAt })
  .annotate({ description: "Report of each sent campaign." })
  .pipe(Iceberg.identifier("id"));
