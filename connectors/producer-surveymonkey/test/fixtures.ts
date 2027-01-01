// Trimmed from real API responses of the test account.

export const surveyListItem = (dateModified: string, responseCount: number) => ({
  id: "424289068",
  title: "Airfoil test - event signup",
  nickname: "event-signup",
  href: "https://api.surveymonkey.com/v3/surveys/424289068",
  date_modified: dateModified,
  response_count: responseCount,
});

export const details = {
  id: "424289068",
  title: "Airfoil test - event signup",
  nickname: "event-signup",
  language: "en",
  folder_id: "0",
  category: "",
  question_count: 1,
  page_count: 1,
  response_count: 0,
  date_created: "2026-12-09T11:53:00",
  date_modified: "2026-12-09T11:53:00",
  buttons_text: {
    next_button: "Next",
    prev_button: "Prev",
    done_button: "Done",
    exit_button: "Exit",
  },
  is_owner: true,
  owner: "532397613",
  footer: true,
  theme_id: "23484975",
  template_id: null,
  custom_variables: {},
  pages: [
    {
      id: "80931731",
      title: "",
      description: "",
      position: 1,
      question_count: 1,
      questions: [
        {
          id: "312353572",
          position: 1,
          visible: true,
          family: "single_choice",
          subtype: "menu",
          layout: null,
          sorting: null,
          required: null,
          validation: null,
          forced_ranking: false,
          headings: [{ heading: "Which session will you join?" }],
          answers: {
            choices: [
              {
                position: 1,
                visible: true,
                text: "Morning workshop",
                quiz_options: { score: 0 },
                id: "2174603857",
              },
              {
                position: 2,
                visible: true,
                text: "Afternoon talk",
                quiz_options: { score: 0 },
                id: "2174603858",
              },
            ],
          },
        },
      ],
    },
  ],
};

export const response = {
  id: "115234494699",
  recipient_id: "",
  collection_mode: "default",
  response_status: "completed",
  custom_value: "",
  first_name: "",
  last_name: "",
  email_address: "",
  ip_address: "",
  logic_path: {},
  metadata: { contact: {} },
  page_path: [],
  collector_id: "441669099",
  survey_id: "424289068",
  language: "en",
  custom_variables: {},
  edit_url: "https://www.surveymonkey.com/r/?sm=edit",
  total_time: 41,
  date_modified: "2026-12-09T11:57:47+00:00",
  date_created: "2026-12-09T11:57:05+00:00",
  pages: [
    {
      id: "80931731",
      questions: [
        {
          id: "312353572",
          answers: [{ choice_id: "2174603857", simple_text: "Morning workshop" }],
          family: "single_choice",
          subtype: "menu",
          heading: "Which session will you join?",
        },
      ],
    },
  ],
};
