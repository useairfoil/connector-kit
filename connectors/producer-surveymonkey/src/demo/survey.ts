import type { Demo } from "@useairfoil/connector-kit";

import type { GroupRows } from "./tables";

import { clock, folders, ownerId, workgroupId } from "./shared";

const noVariables: ReadonlyMap<string, string> = new Map();

const kinds = [
  ["Customer feedback", "customer_feedback", folders[0][0]],
  ["Event signup", "events", folders[1][0]],
  ["Team pulse", "human_resources", folders[2][0]],
] as const;

const usage = ["Every day", "Every week", "Every month", "Rarely"];
const features = ["Reports", "Dashboards", "Exports", "Alerts"];
const aspects = ["Speed", "Ease of use", "Support"];
const ratings = ["Poor", "Fair", "Good", "Great"];
const comments = [
  "Exports could be faster.",
  "Love the new dashboards.",
  "Support answered within an hour.",
  "Hard to find the alert settings.",
  "Works well for our weekly reviews.",
];

/**
 * One group is one survey: two pages with a single choice, multiple choice,
 * rating matrix and open question, a web link, now and then an email
 * collector with an invitation, and its responses.
 */
export const surveyRows = (index: number, context: Demo.DemoContext): GroupRows => {
  const { faker, now } = context;
  const { daysAgo, addMinutes } = clock(context);
  const readAt = now;

  const base = 529236341 + index * 1000;
  const surveyId = String(base);
  const id = (offset: number) => String(base * 10 + offset);
  const [kindName, category, folderId] = kinds[index % kinds.length];
  const created = daysAgo(faker.number.int({ min: 10, max: 300 }));
  const sm = () => faker.string.alphanumeric(44);

  const [firstPage, secondPage] = [id(1), id(2)];
  const pageIds = [firstPage, secondPage];
  const question = (offset: number) => id(10 + offset);
  const option = (q: number, offset: number) => id(100 + q * 20 + offset);

  const questions = [
    {
      id: question(0),
      page: 0,
      position: 1,
      family: "single_choice",
      subtype: "vertical",
      text: "How often do you use the product?",
    },
    {
      id: question(1),
      page: 0,
      position: 2,
      family: "multiple_choice",
      subtype: "vertical",
      text: "Which features do you use?",
    },
    {
      id: question(2),
      page: 1,
      position: 1,
      family: "matrix",
      subtype: "rating",
      text: "How would you rate us on each of these?",
    },
    {
      id: question(3),
      page: 1,
      position: 2,
      family: "open_ended",
      subtype: "essay",
      text: "Anything else you'd like to tell us?",
    },
  ];

  const choice = (q: number, kind: string, texts: ReadonlyArray<string>, start = 0) =>
    texts.map((text, position) => ({
      key: `${question(q)}:${option(q, start + position)}`,
      id: option(q, start + position),
      position: position + 1,
      visible: true,
      text,
      kind,
      question_id: question(q),
      survey_id: surveyId,
      readAt,
    }));
  const options = [
    ...choice(0, "choice", usage),
    { ...choice(0, "other", ["Other (please say)"], 10)[0], position: 0 },
    ...choice(1, "choice", features),
    ...choice(2, "row", aspects),
    ...choice(2, "col", ratings, 10).map((col, position) => ({ ...col, weight: position + 1 })),
  ];

  const weblinkId = String(466606835 + index * 10);
  const emailId = String(466606836 + index * 10);
  const hasEmail = faker.datatype.boolean(0.3);
  const messageId = id(500);
  const recipients = hasEmail
    ? Array.from({ length: faker.number.int({ min: 5, max: 12 }) }, (_, at) => ({
        id: String(7000000000 + index * 100 + at),
      }))
    : [];

  const responseCount = faker.number.int({ min: 3, max: 30 });
  const responses = Array.from({ length: responseCount }, (_, at) => {
    const started = addMinutes(created, faker.number.int({ min: 60, max: 60 * 24 * 9 }));
    const time = faker.number.int({ min: 40, max: 600 });
    const partial = faker.datatype.boolean(0.1);
    const recipient = hasEmail ? recipients[at] : undefined;
    return {
      id: String(119268302278 + index * 100 + at),
      survey_id: surveyId,
      collector_id: recipient ? emailId : weblinkId,
      recipient_id: recipient?.id ?? "",
      response_status: partial ? "partial" : "completed",
      collection_mode: "default",
      total_time: time,
      language: "en",
      ip_address: faker.internet.ipv4(),
      first_name: "",
      last_name: "",
      email_address: "",
      custom_value: "",
      custom_variables: noVariables,
      metadata: JSON.stringify({ contact: {} }),
      page_path: JSON.stringify([]),
      logic_path: JSON.stringify({}),
      analyze_url: `https://www.surveymonkey.com/analyze/browse/${sm()}?respondent_id=${String(119268302278 + index * 100 + at)}`,
      date_created: started,
      date_modified: addMinutes(started, Math.ceil(time / 60)),
      partial,
    };
  });

  const answers = responses.flatMap(({ partial, ...response }) => {
    const row = (q: number, place: number, answer: object) => ({
      key: `${response.id}:${question(q)}:${place}`,
      response_id: response.id,
      survey_id: surveyId,
      page_id: q < 2 ? firstPage : secondPage,
      question_id: question(q),
      ...answer,
      date_modified: response.date_modified,
    });
    const used = faker.number.int({ min: 0, max: usage.length - 1 });
    const picked = faker.helpers.arrayElements(
      features.map((_, at) => at),
      { min: 1, max: 3 },
    );
    const first = [
      row(0, 0, { choice_id: option(0, used), simple_text: usage[used] }),
      ...picked.map((at, place) =>
        row(1, place, { choice_id: option(1, at), simple_text: features[at] }),
      ),
    ];
    if (partial) return first;
    const rated = aspects.map((aspect, at) => {
      const score = faker.number.int({ min: 1, max: 4 });
      return row(2, at, {
        row_id: option(2, at),
        choice_id: option(2, 10 + score - 1),
        simple_text: `${aspect} | ${ratings[score - 1]}`,
        choice_metadata: { weight: String(score) },
      });
    });
    const comment = faker.helpers.maybe(() => faker.helpers.arrayElement(comments), {
      probability: 0.4,
    });
    return [
      ...first,
      ...rated,
      ...(comment === undefined ? [] : [row(3, 0, { text: comment, simple_text: comment })]),
    ];
  });

  const modified = responses.reduce(
    (latest, { date_modified }) => (date_modified > latest ? date_modified : latest),
    created,
  );
  const collector = (collectorId: string, type: string, name: string) => ({
    id: collectorId,
    survey_id: surveyId,
    name,
    type,
    status: "open",
    url:
      type === "weblink"
        ? `https://www.surveymonkey.com/r/${faker.string.alphanumeric(7).toUpperCase()}`
        : null,
    response_count: responses.filter((response) => response.collector_id === collectorId).length,
    anonymous_type: "not_anonymous",
    allow_multiple_responses: false,
    edit_response_type: "until_complete",
    response_limit: null,
    close_date: null,
    closed_page_message:
      "This survey is currently closed.  Please contact the author of this survey for further assistance.",
    redirect_type: "url",
    redirect_url: "https://www.surveymonkey.com",
    thank_you_page: { is_enabled: false, message: "Thank you for submitting your responses!" },
    thank_you_message: "Thank you for submitting your responses!",
    disqualification_type: "message",
    disqualification_message: "Thank you for completing our survey!",
    disqualification_url: "https://www.surveymonkey.com",
    display_survey_results: false,
    password_enabled: false,
    respondent_authentication: false,
    sender_email: type === "email" ? "maya.okafor@example.com" : null,
    date_created: addMinutes(created, 5),
    date_modified: addMinutes(created, 5),
    readAt,
  });

  const title = `${kindName} ${index + 1}`;
  return {
    surveys: [
      {
        id: surveyId,
        title,
        nickname: title.toLowerCase().replaceAll(" ", "-"),
        owner: ownerId,
        is_owner: true,
        language: "en",
        category,
        folder_id: folderId,
        theme_id: "23484975",
        template_id: null,
        question_count: questions.length,
        page_count: pageIds.length,
        response_count: responses.length,
        footer: true,
        custom_variables: noVariables,
        buttons_text: {
          next_button: "Next",
          prev_button: "Prev",
          done_button: "Done",
          exit_button: "Exit",
        },
        date_created: created,
        date_modified: modified,
        preview: `https://www.surveymonkey.com/r/Preview/?sm=${sm()}`,
        edit_url: `https://www.surveymonkey.com/create/?sm=${sm()}`,
        collect_url: `https://www.surveymonkey.com/collect/list?sm=${sm()}`,
        analyze_url: `https://www.surveymonkey.com/analyze/${sm()}`,
        summary_url: `https://www.surveymonkey.com/summary/${sm()}`,
        readAt,
      },
    ],
    survey_pages: pageIds.map((pageId, at) => ({
      id: pageId,
      title: at === 0 ? "About you" : "Your rating",
      description: "",
      position: at + 1,
      question_count: 2,
      survey_id: surveyId,
      readAt,
    })),
    survey_questions: questions.map(({ page, text, ...item }) => ({
      ...item,
      visible: true,
      headings: [{ heading: text }],
      required:
        item.position === 1
          ? JSON.stringify({ text: "Please answer.", type: "all", amount: "0" })
          : null,
      validation: null,
      forced_ranking: false,
      sorting: null,
      layout: null,
      page_id: page === 0 ? firstPage : secondPage,
      survey_id: surveyId,
      readAt,
    })),
    question_options: options,
    workgroup_shares:
      category === "customer_feedback"
        ? [
            {
              id: `share-${surveyId}`,
              workgroup_id: workgroupId,
              organization_id: "8810245",
              owner_user_id: ownerId,
              resource_type: "survey",
              resource_id: surveyId,
              created_at: addMinutes(created, 30),
              readAt,
            },
          ]
        : [],
    collectors: [
      collector(weblinkId, "weblink", "Web Link 1"),
      ...(hasEmail ? [collector(emailId, "email", "Email Invitation 1")] : []),
    ],
    collector_messages: hasEmail
      ? [
          {
            key: `${emailId}:${messageId}`,
            collector_id: emailId,
            id: messageId,
            type: "invite",
            status: "sent",
            subject: "We want your opinion",
            body: "<p>Please take a few minutes to answer our survey.</p>[SurveyLink]",
            recipient_status: null,
            is_branding_enabled: true,
            is_scheduled: false,
            scheduled_date: null,
            date_created: addMinutes(created, 10),
            readAt,
          },
        ]
      : [],
    message_recipients: recipients.map(({ id: recipientId }) => {
      const answered = responses.find((response) => response.recipient_id === recipientId);
      return {
        key: `${messageId}:${recipientId}`,
        collector_id: emailId,
        message_id: messageId,
        id: recipientId,
        email: faker.internet.exampleEmail().toLowerCase(),
        phone_number: null,
        mail_status: "sent",
        survey_response_status:
          answered === undefined
            ? "not_responded"
            : answered.partial
              ? "partially_responded"
              : "completely_responded",
        custom_fields: new Map([["1", faker.company.name()]]),
        extra_fields: new Map(),
        readAt,
      };
    }),
    responses: responses.map(({ partial: _, ...response }) => response),
    response_answers: answers,
  };
};
