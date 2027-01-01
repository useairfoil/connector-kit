import type { Demo } from "@useairfoil/connector-kit";

import type { GroupRows } from "./tables";

import {
  automationEmails,
  automationId,
  campaignFolders,
  clock,
  emailDomains,
  hexId,
  interests,
  links,
  lists,
  memberId,
  products,
  segments,
  storeId,
  surveyId,
  surveyQuestions,
  variantId,
} from "./shared";

const membersPerGroup = 12;
const subjects = [
  "Fresh from the roaster",
  "New single origin just landed",
  "Your brew guide for the week",
  "Last chance: holiday blends",
  "Wholesale price list for next month",
] as const;

/**
 * One group is one sent campaign, every three days going back, with the
 * contacts who joined its audience since the last one: their sends, opens,
 * clicks and orders.
 */
export const campaignRows = (index: number, context: Demo.DemoContext): GroupRows => {
  const { faker } = context;
  const { daysAgo, minutesAfter } = clock(context);
  const list = index % 3 === 2 ? 1 : 0;
  const [listId, listName, fromName] = lists[list];
  const campaignId = hexId(0x3c00a10000, index);
  const sent = daysAgo(index * 3 + 1);
  const readAt = context.now;
  const subject = faker.helpers.arrayElement(subjects);

  const members = Array.from({ length: membersPerGroup }, (_, offset) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = faker.internet
      .email({ firstName, lastName, provider: faker.helpers.arrayElement(emailDomains) })
      .toLowerCase();
    const joined = minutesAfter(sent, -faker.number.int({ min: 60, max: 3 * 24 * 60 }));
    const id = memberId(email);
    const unsubscribed = faker.datatype.boolean(0.05);
    return {
      key: `${listId}:${id}`,
      id,
      email_address: email,
      unique_email_id: faker.string.hexadecimal({ length: 10, casing: "lower", prefix: "" }),
      contact_id: faker.string.hexadecimal({ length: 32, casing: "lower", prefix: "" }),
      full_name: `${firstName} ${lastName}`,
      web_id: BigInt(500000 + index * membersPerGroup + offset),
      email_type: "html",
      status: unsubscribed ? "unsubscribed" : "subscribed",
      merge_fields: new Map([
        ["FNAME", firstName],
        ["LNAME", lastName],
        ["ADDRESS", ""],
        ["PHONE", ""],
        ["BIRTHDAY", ""],
      ]),
      interests: new Map(
        interests
          .filter(([, category]) => (category === 0) === (list === 0))
          .map(([interestId]) => [interestId, faker.datatype.boolean(0.4)] as const),
      ),
      stats: {
        avg_open_rate: faker.number.float({ min: 0, max: 1, fractionDigits: 2 }),
        avg_click_rate: faker.number.float({ min: 0, max: 0.2, fractionDigits: 2 }),
      },
      ip_signup: faker.internet.ipv4(),
      timestamp_signup: joined,
      ip_opt: faker.internet.ipv4(),
      timestamp_opt: joined,
      member_rating: faker.number.int({ min: 1, max: 5 }),
      last_changed: unsubscribed ? minutesAfter(sent, 600) : joined,
      language: "en",
      vip: faker.datatype.boolean(0.03),
      email_client: "",
      location: {
        latitude: 0,
        longitude: 0,
        gmtoff: 0,
        dstoff: 0,
        country_code: faker.helpers.arrayElement(["US", "GB", "DE", "CA", "AU"]),
        timezone: "",
        region: "",
      },
      source: faker.helpers.arrayElement(["Hosted Signup Form", "API - Shopify", "Import"]),
      tags_count: 0,
      tags: [],
      list_id: listId,
    };
  });

  const tagged = segments.filter(
    ([, segmentList, , type]) => segmentList === list && type === "static",
  );
  const opened = members.filter(() => faker.datatype.boolean(0.45));
  const clicked = opened.filter(() => faker.datatype.boolean(0.25));
  const unsubscribed = members.filter((member) => member.status === "unsubscribed");
  const buyers = list === 0 ? clicked.slice(0, 2) : [];
  const recipientRow = (member: (typeof members)[number]) => ({
    email_id: member.id,
    email_address: member.email_address,
    campaign_id: campaignId,
    list_id: listId,
  });

  const orders = buyers.map((buyer, offset) => {
    const lines = faker.helpers
      .arrayElements(products, { min: 1, max: 2 })
      .map(([productId, title, , variants]) => {
        const product = products.findIndex(([id]) => id === productId);
        return {
          id: `line_${index}_${offset}_${product}`,
          product_id: productId,
          product_title: title,
          product_variant_id: variantId(product, 0),
          product_variant_title: variants[0][0],
          quantity: faker.number.int({ min: 1, max: 3 }),
          price: variants[0][1],
        };
      });
    return {
      id: `order_${10000 + index * 10 + offset}`,
      customerId: `cust_${index}_${offset}`,
      buyer,
      lines,
      total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      placed: minutesAfter(sent, faker.number.int({ min: 30, max: 24 * 60 })),
    };
  });

  return {
    list_members: members.map((member) =>
      tagged.length > 0 && faker.datatype.boolean(0.3)
        ? { ...member, tags_count: 1, tags: [{ id: tagged[0][0], name: tagged[0][2] }] }
        : member,
    ),
    segment_members:
      tagged.length === 0
        ? []
        : members.slice(0, 3).map((member) => ({
            key: `${listId}:${tagged[0][0]}:${member.id}`,
            segment_id: tagged[0][0],
            id: member.id,
            email_address: member.email_address,
            status: member.status,
            list_id: listId,
            readAt,
          })),
    abuse_reports:
      index % 9 === 4
        ? [
            {
              key: `${listId}:${8000 + index}`,
              id: BigInt(8000 + index),
              campaign_id: campaignId,
              list_id: listId,
              email_id: members[0].id,
              email_address: members[0].email_address,
              vip: false,
              date: minutesAfter(sent, 90),
              readAt,
            },
          ]
        : [],
    campaigns: [
      {
        id: campaignId,
        web_id: BigInt(9100 + index),
        type: "regular",
        create_time: daysAgo(index * 3 + 3),
        archive_url: `http://eepurl.com/nw${campaignId.slice(-6)}`,
        status: "sent",
        emails_sent: members.length,
        send_time: sent,
        content_type: "template",
        resendable: true,
        recipients: {
          list_id: listId,
          list_is_active: true,
          list_name: listName,
          recipient_count: members.length,
        },
        settings: {
          subject_line: subject,
          preview_text: "Small batches, roasted this week.",
          title: `${subject} (${sent.toISOString().slice(0, 10)})`,
          from_name: fromName,
          reply_to: "hello@northwind.example",
          to_name: "*|FNAME|*",
          folder_id: campaignFolders[list][0],
          template_id: 10051n,
        },
        report_summary: {
          opens: opened.length * 2,
          unique_opens: opened.length,
          open_rate: opened.length / members.length,
          clicks: clicked.length,
          subscriber_clicks: clicked.length,
          click_rate: clicked.length / members.length,
        },
        readAt,
      },
    ],
    campaign_feedback:
      index % 4 === 0
        ? [
            {
              key: `${campaignId}:${7000 + index}`,
              feedback_id: BigInt(7000 + index),
              message: "Can we move the shop link above the fold?",
              is_complete: true,
              created_by: "Northwind Marketing",
              created_at: daysAgo(index * 3 + 2),
              updated_at: daysAgo(index * 3 + 2),
              source: "web",
              campaign_id: campaignId,
              readAt,
            },
          ]
        : [],
    campaign_reports: [
      {
        id: campaignId,
        campaign_title: `${subject} (${sent.toISOString().slice(0, 10)})`,
        type: "regular",
        list_id: listId,
        list_is_active: true,
        list_name: listName,
        subject_line: subject,
        emails_sent: members.length,
        abuse_reports: index % 9 === 4 ? 1 : 0,
        unsubscribed: unsubscribed.length,
        send_time: sent,
        bounces: { hard_bounces: 0, soft_bounces: index % 5 === 0 ? 1 : 0, syntax_errors: 0 },
        forwards: { forwards_count: 0, forwards_opens: 0 },
        opens: {
          opens_total: opened.length * 2,
          proxy_excluded_opens: opened.length,
          unique_opens: opened.length,
          proxy_excluded_unique_opens: Math.ceil(opened.length / 2),
          open_rate: opened.length / members.length,
          last_open: opened.length > 0 ? minutesAfter(sent, 600) : null,
        },
        clicks: {
          clicks_total: clicked.length,
          unique_clicks: clicked.length,
          unique_subscriber_clicks: clicked.length,
          click_rate: clicked.length / members.length,
          last_click: clicked.length > 0 ? minutesAfter(sent, 620) : null,
        },
        readAt,
      },
    ],
    campaign_email_activity: [
      ...opened.map((member) => {
        const timestamp = minutesAfter(sent, faker.number.int({ min: 5, max: 600 }));
        return {
          key: `${campaignId}:${member.id}:open:${timestamp.toISOString()}`,
          ...recipientRow(member),
          action: "open",
          timestamp,
          ip: faker.internet.ipv4(),
        };
      }),
      ...clicked.map((member) => {
        const timestamp = minutesAfter(sent, faker.number.int({ min: 601, max: 900 }));
        const url = faker.helpers.arrayElement(links);
        return {
          key: `${campaignId}:${member.id}:click:${timestamp.toISOString()}:${url}`,
          ...recipientRow(member),
          action: "click",
          timestamp,
          url,
          ip: faker.internet.ipv4(),
        };
      }),
    ],
    campaign_recipients: members.map((member) => ({
      key: `${campaignId}:${member.id}`,
      ...recipientRow(member),
      vip: member.vip,
      status: "sent",
      open_count: opened.includes(member) ? 2 : 0,
      last_open: opened.includes(member) ? minutesAfter(sent, 600) : null,
      readAt,
    })),
    campaign_unsubscribes: unsubscribed.map((member) => ({
      key: `${campaignId}:${member.id}`,
      ...recipientRow(member),
      vip: false,
      timestamp: member.last_changed,
      reason: "N/A (Unsubscribed from the link in the email)",
      readAt,
    })),
    campaign_links: links.map((url, link) => {
      const clicks = clicked.filter((_, offset) => offset % links.length === link).length;
      return {
        key: `${campaignId}:${hexId(0x6a00000000 + index * 10, link)}`,
        id: hexId(0x6a00000000 + index * 10, link),
        url,
        total_clicks: clicks,
        click_percentage: clicked.length === 0 ? 0 : clicks / clicked.length,
        unique_clicks: clicks,
        unique_click_percentage: clicked.length === 0 ? 0 : clicks / clicked.length,
        last_click: clicks > 0 ? minutesAfter(sent, 620) : null,
        campaign_id: campaignId,
        readAt,
      };
    }),
    campaign_domain_performance: emailDomains.map((domain) => {
      const toDomain = members.filter((member) => member.email_address.endsWith(`@${domain}`));
      const opens = toDomain.filter((member) => opened.includes(member)).length;
      return {
        key: `${campaignId}:${domain}`,
        campaign_id: campaignId,
        domain,
        emails_sent: toDomain.length,
        bounces: 0,
        opens,
        clicks: toDomain.filter((member) => clicked.includes(member)).length,
        unsubs: toDomain.filter((member) => unsubscribed.includes(member)).length,
        delivered: toDomain.length,
        emails_pct: toDomain.length / members.length,
        bounces_pct: 0,
        opens_pct: opened.length === 0 ? 0 : opens / opened.length,
        clicks_pct: 0,
        unsubs_pct: 0,
        readAt,
      };
    }),
    campaign_locations: [
      ["US", "OR", "Oregon"],
      ["GB", "ENG", "England"],
    ].map(([countryCode, region, regionName]) => ({
      key: `${campaignId}:${countryCode}:${region}`,
      campaign_id: campaignId,
      country_code: countryCode,
      region,
      region_name: regionName,
      opens: Math.ceil(opened.length / 2),
      proxy_excluded_opens: Math.ceil(opened.length / 4),
      readAt,
    })),
    campaign_product_activity: orders.flatMap((order) =>
      order.lines.map((line) => ({
        key: `${campaignId}:${line.product_variant_id}`,
        campaign_id: campaignId,
        title: line.product_title,
        sku: line.product_variant_id,
        total_revenue: line.price * line.quantity,
        total_purchased: line.quantity,
        currency_code: "USD",
        readAt,
      })),
    ),
    automation_queue:
      list === 0
        ? members.slice(0, 2).map((member) => ({
            key: `${automationEmails[1][0]}:${member.id}`,
            id: member.id,
            workflow_id: automationId,
            email_id: automationEmails[1][0],
            list_id: listId,
            email_address: member.email_address,
            next_send: minutesAfter(member.timestamp_opt, 2 * 24 * 60),
            readAt,
          }))
        : [],
    automation_removed_subscribers:
      unsubscribed.length > 0 && list === 0
        ? [
            {
              key: `${automationId}:${unsubscribed[0].id}`,
              id: unsubscribed[0].id,
              workflow_id: automationId,
              list_id: listId,
              email_address: unsubscribed[0].email_address,
              readAt,
            },
          ]
        : [],
    survey_answers:
      list === 0
        ? opened.slice(0, 1).flatMap((member) =>
            surveyQuestions.map(([questionId, , type]) => ({
              key: `${surveyId}:${questionId}:a${index}${questionId}`,
              survey_id: surveyId,
              question_id: questionId,
              id: `a${index}${questionId}`,
              value:
                type === "pickOne" ? "Pour-over" : type === "range" ? "9" : "A natural Ethiopian",
              response_id: `r${index}`,
              submitted_at: minutesAfter(sent, 700),
              contact: {
                email_id: member.id,
                email: member.email_address,
                full_name: member.full_name,
                status: "Subscribed",
              },
              is_new_contact: false,
              readAt,
            })),
          )
        : [],
    customers: orders.map((order) => ({
      key: `${storeId}:${order.customerId}`,
      store_id: storeId,
      id: order.customerId,
      email_address: order.buyer.email_address,
      opt_in_status: true,
      first_name: order.buyer.merge_fields.get("FNAME"),
      last_name: order.buyer.merge_fields.get("LNAME"),
      orders_count: 1,
      total_spent: order.total,
      created_at: order.placed,
      updated_at: order.placed,
      readAt,
    })),
    orders: orders.map((order) => ({
      key: `${storeId}:${order.id}`,
      store_id: storeId,
      id: order.id,
      customer: { id: order.customerId, email_address: order.buyer.email_address },
      campaign_id: campaignId,
      financial_status: "paid",
      fulfillment_status: "shipped",
      currency_code: "USD",
      order_total: order.total,
      discount_total: 0,
      tax_total: 0,
      shipping_total: 0,
      processed_at_foreign: order.placed,
      updated_at_foreign: order.placed,
      readAt,
    })),
    order_lines: orders.flatMap((order) =>
      order.lines.map((line) => ({
        key: `${storeId}:${order.id}:${line.id}`,
        store_id: storeId,
        order_id: order.id,
        ...line,
        discount: 0,
        readAt,
      })),
    ),
    carts: orders.slice(0, 1).map((order) => ({
      key: `${storeId}:cart_${index}`,
      store_id: storeId,
      id: `cart_${index}`,
      customer: { id: order.customerId, email_address: order.buyer.email_address },
      campaign_id: campaignId,
      checkout_url: `https://shop.northwind.example/cart/${index}`,
      currency_code: "USD",
      order_total: order.lines[0].price,
      created_at: order.placed,
      updated_at: order.placed,
      readAt,
    })),
    cart_lines: orders.slice(0, 1).map((order) => ({
      key: `${storeId}:cart_${index}:${order.lines[0].id}`,
      store_id: storeId,
      cart_id: `cart_${index}`,
      ...order.lines[0],
      quantity: 1,
      readAt,
    })),
  };
};
