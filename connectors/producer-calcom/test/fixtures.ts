// Shapes and values from the examples in Cal.com's OpenAPI spec.

export const booking = {
  id: 123,
  uid: "booking_uid_123",
  title: "Consultation",
  description: "Learn how to integrate scheduling into marketplace.",
  hosts: [
    {
      id: 1,
      uuid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
      name: "Jane Doe",
      email: "jane100@example.com",
      displayEmail: "jane100@example.com",
      username: "jane100",
      timeZone: "America/Los_Angeles",
    },
  ],
  status: "accepted",
  start: "2024-08-13T15:30:00Z",
  end: "2024-08-13T16:30:00Z",
  duration: 60,
  eventTypeId: 50,
  eventType: { id: 50, slug: "some-event" },
  location: "https://example.com/meeting",
  absentHost: false,
  createdAt: "2024-08-13T15:30:00Z",
  updatedAt: null,
  metadata: {},
  attendees: [
    {
      name: "John Doe",
      email: "john@example.com",
      displayEmail: "john@example.com",
      timeZone: "America/New_York",
      language: "en",
      absent: false,
    },
  ],
  guests: [],
  bookingFieldsResponses: { notes: "See you then" },
};

export const schedule = {
  id: 254,
  ownerId: 478,
  name: "Catch up hours",
  timeZone: "Europe/Rome",
  availability: [{ days: ["Monday", "Tuesday"], startTime: "17:00", endTime: "19:00" }],
  isDefault: true,
  overrides: [{ date: "2024-05-20", startTime: "18:00", endTime: "21:00" }],
};

export const team = { id: 7, name: "Sales", slug: "sales", isOrganization: false };

export const membership = {
  id: 31,
  userId: 478,
  teamId: 8,
  accepted: true,
  role: "MEMBER",
  user: { uuid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301", email: "jane100@example.com" },
};

export const connectedCalendars = {
  connectedCalendars: [
    {
      integration: { slug: "google-calendar", name: "Google Calendar" },
      credentialId: 11,
      calendars: [
        {
          externalId: "jane100@example.com",
          integration: "google_calendar",
          name: "jane100@example.com",
          primary: true,
          readOnly: false,
          email: "jane100@example.com",
          isSelected: true,
          credentialId: 11,
        },
        {
          externalId: "en.usa#holiday@group.v.calendar.google.com",
          integration: "google_calendar",
          name: "Holidays in United States",
          primary: false,
          readOnly: true,
          email: "jane100@example.com",
          isSelected: false,
          credentialId: 11,
        },
      ],
    },
  ],
  destinationCalendar: { externalId: "jane100@example.com", credentialId: 11 },
};

export const event = (uuid: string) => ({
  uuid,
  slug: "launch",
  title: "Launch party",
  startTime: "2026-11-20T18:00:00.000Z",
  endTime: "2026-11-20T21:00:00.000Z",
  timeZone: "Europe/Rome",
  visibility: "PUBLIC",
  category: "meetup",
  hidden: false,
  status: "published",
  kind: "single",
  locations: [],
  requiresApproval: false,
  registrationOpensAt: null,
  registrationClosesAt: null,
  waitlistEnabled: false,
  registrationFields: [],
  hosts: [{ userId: 478, name: "Jane Doe", username: "jane100" }],
});

export const registration = {
  type: "event",
  registrationId: "0199b5d2-7c1e-7f3a-9b4d-2e6f8a1c3d5e",
  name: "John Doe",
  email: "john@example.com",
  status: "CONFIRMED",
  rsvpResponse: "YES",
  createdAt: "2026-11-30T10:00:00.000Z",
  noShow: false,
};

export const routingForm = (id: string) => ({
  id,
  name: "Sales inquiry",
  description: null,
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  userId: 478,
  teamId: 7,
  disabled: false,
  fields: [],
  routes: [],
  settings: null,
});

export const routingFormResponse = (id: number, formId: string) => ({
  id,
  formId,
  formFillerId: "filler-1",
  routedToBookingUid: "booking_uid_123",
  response: { email: { value: "john@example.com" } },
  createdAt: "2026-02-01T00:00:00.000Z",
});

export const eventType = (id: number) => ({
  id,
  title: "Intro call",
  slug: `intro-${id}`,
  description: "A short first call.",
  lengthInMinutes: 30,
  hidden: false,
  price: 0,
  currency: "usd",
  locations: [{ type: "integration", integration: "cal-video" }],
  bookingFields: [],
  recurrence: null,
  metadata: {},
  isInstantEvent: false,
});

export const historyEntry = {
  id: "018f4c2e-3f1a-7abc-9def-0123456789ab",
  action: "EVENT_TYPE_MODIFIED",
  type: "RECORD_MODIFIED",
  timestamp: "2026-01-01T00:00:00.000Z",
  source: "WEBAPP",
  actor: {
    type: "USER",
    displayName: "Ada Lovelace",
    displayEmail: "ada@example.com",
    displayAvatar: null,
  },
  impersonatedBy: null,
  actionDisplayTitle: "Ada Lovelace modified the event type",
  displayFields: [],
  displayJson: null,
  hasError: false,
};
