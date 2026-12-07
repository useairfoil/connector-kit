import type { Demo } from "@useairfoil/connector-kit";

import {
  adjustmentCategories,
  atsEmploymentTypes,
  atsJobPosting,
  atsJobs,
  atsLocation,
  clock,
  contractCustomField,
  countries,
  currencies,
  day,
  departments,
  gpEntities,
  jobTitles,
  legalEntities,
  managers,
  managerEmail,
  payrollCycleId,
  payrollMonths,
  peopleCustomField,
  seniorities,
  type SetupRows,
  shiftRates,
  teams,
  timeOffPolicies,
  timeOffTypes,
} from "./shared";

const organizationId = "3b9c2d1e-0000-4a1b-8c2d-000000000001";

/** One organization with three legal entities, and Deel's lookups. */
export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { now } = context;
  const { daysAgo, monthStart } = clock(context);
  const readAt = now;
  const founded = daysAgo(900);

  const payrollCycles = gpEntities.flatMap((entity) =>
    Array.from({ length: payrollMonths }, (_, monthsAgo) => ({
      id: payrollCycleId(entity, monthsAgo),
      type: "REGULAR",
      date_start: monthStart(monthsAgo),
      date_end: new Date(monthStart(monthsAgo - 1).getTime() - 1),
      // The open month has no report yet.
      has_g2n_report: monthsAgo > 0,
      legal_entity_id: legalEntities[entity][0],
      readAt,
    })),
  );

  return {
    organizations: [{ id: organizationId, name: "Northwind Labs", readAt }],
    legal_entities: legalEntities.map(([id, name, country], index) => ({
      id,
      name,
      country,
      status: "active",
      entity_type: index === 0 ? "C Corporation" : "Private limited company",
      created_at: founded,
      updated_at: founded,
      readAt,
    })),
    teams: teams.map(([id, name]) => ({ id, name, readAt })),
    departments: departments.map(([id, name]) => ({ id, name, readAt })),
    groups: teams.map(([id, name], team) => ({
      id: id.replace("5a8d7e10", "6b9e8f21"),
      name: `${name} leadership`,
      status: "active",
      managers: team === 0 ? 2 : 1,
      created_at: founded,
      updated_at: founded,
      readAt,
    })),
    managers: managers.map(([id, first_name, last_name], manager) => ({
      id,
      first_name,
      last_name,
      email: managerEmail(manager),
      readAt,
    })),
    organization_structures: [
      {
        id: "0e1f2a3b-0009-4c5d-8e6f-7a8b9c0d1e01",
        name: "Departments",
        type: "department",
        editable: true,
        created_at: founded,
        teams_count: departments.length,
        enable_roles: false,
        is_multiselect: false,
        teams: departments.map(([id, name]) => ({ id, name, created_at: founded })),
        readAt,
      },
    ],
    contract_custom_fields: [
      {
        id: contractCustomField,
        name: "Budget code",
        placement: "contract",
        description: "Finance budget the contract is paid from.",
        created_at: founded,
        readAt,
      },
    ],
    people_custom_fields: [
      {
        id: peopleCustomField,
        name: "T-shirt size",
        placement: "personal",
        description: "For the welcome pack.",
        created_at: founded,
        readAt,
      },
    ],
    time_off_policies: timeOffPolicies.map(([id, name], policy) => ({
      id,
      name,
      created_at: founded,
      updated_at: founded,
      leave_type: ["VACATION", "SICK_LEAVE", "PARENTAL_LEAVE"][policy],
      payment_type: "PAID",
      tracking_cadence: "YEARLY",
      tracking_unit: "DAYS",
      is_event_based: policy === 2,
      time_off_types: [{ id: timeOffTypes[policy], name }],
      readAt,
    })),
    adjustment_categories: adjustmentCategories.map(([id, name, label]) => ({
      id,
      name,
      label,
      unit_type: "currency",
      readAt,
    })),
    deel_invoices: Array.from({ length: 12 }, (_, monthsAgo) => ({
      id: `dinv-${day(monthStart(monthsAgo))}`,
      label: `DEEL-${day(monthStart(monthsAgo)).slice(0, 7)}`,
      total: (1450 + monthsAgo * 35).toFixed(2),
      status: monthsAgo === 0 ? "pending" : "paid",
      currency: "USD",
      created_at: monthStart(monthsAgo),
      readAt,
    })),
    refund_statements: [
      {
        id: "e5f6a7b8-0010-4c1d-8e2f-3a4b5c6d7e01",
        label: "RS-2001",
        amount: "320.00",
        status: "paid",
        currency: "USD",
        payment_method: "bank_transfer",
        created_at: daysAgo(64),
        paid_at: daysAgo(58),
        readTime: readAt,
      },
    ],
    legal_entity_cost_centers: legalEntities.flatMap(([id, , country], entity) =>
      ["R&D", "Commercial"].map((name, index) => ({
        legal_entity_id: id,
        id: BigInt(entity * 10 + index + 1),
        cost_center_name: `${name} ${country}`,
        cost_center_number: `${country}-${100 + index}`,
        created_at: founded,
        updated_at: founded,
        readAt,
      })),
    ),
    payroll_cycles: payrollCycles,
    payroll_reports: payrollCycles.map((cycle) => ({
      legal_entity_id: cycle.legal_entity_id,
      id: cycle.id.replace("pc-", "pr-"),
      status: cycle.has_g2n_report ? "CLOSED" : "OPEN",
      start_date: cycle.date_start,
      end_date: cycle.date_end,
      lock_date: new Date(cycle.date_end.getTime() - 5 * 24 * 60 * 60 * 1000),
      readAt,
    })),
    ats_jobs: atsJobs.map(([id, title, department], job) => ({
      id,
      title,
      status: job === 3 ? "closed" : "open",
      opened_at: daysAgo(200 - job * 30),
      closed_at: job === 3 ? daysAgo(20) : null,
      created_at: daysAgo(210 - job * 30),
      updated_at: daysAgo(job * 5 + 1),
      is_confidential: false,
      work_arrangement_enum: "REMOTE",
      job_departments: [
        {
          id: `${id}-d`,
          department: { id: departments[department][0], name: departments[department][1] },
        },
      ],
    })),
    ats_job_postings: atsJobs.map(([id, title], job) => ({
      id: atsJobPosting(job),
      job_id: id,
      title,
      richtext_description: `<p>Join Northwind Labs as a ${title}.</p>`,
      is_compensation_visible: true,
      created_at: daysAgo(200 - job * 30),
      updated_at: daysAgo(30),
      readAt,
    })),
    countries: countries.map(([code, name, default_currency, eor_support]) => ({
      code,
      name,
      default_currency,
      eor_support,
      visa_support: code !== "IN",
      state_type: code === "US" ? "state" : "",
      states: [],
      readAt,
    })),
    currencies: currencies.map(([code, name]) => ({ code, name, readAt })),
    job_titles: jobTitles.map(([id, name]) => ({ id, name, readAt })),
    seniorities: seniorities.map(([id, name, level]) => ({ id, name, level, readAt })),
    ...settingsRows(context),
    ...hiringRows(context),
  };
};

/** The organization's settings, admin tasks and payroll setup. */
const settingsRows = (context: Demo.DemoContext): Partial<SetupRows> => {
  const { now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const founded = daysAgo(900);
  const admin = {
    id: managers[2][0],
    first_name: managers[2][1],
    last_name: managers[2][2],
    email: managerEmail(2),
  };

  return {
    organization_tasks: (
      [
        ["Approve expense: coworking space", "EXPENSE_REQUESTS", "PENDING", 2],
        ["Sign the German entity's payroll mandate", "LEGAL_ENTITY_DOCUMENTS", "PENDING", 6],
        ["Add a cost center to new contracts", "SETUP", "COMPLETED", 40],
        ["Clarify a missing receipt", "EXPENSES_TO_CLARIFY", "DISMISSED", 75],
      ] as const
    ).map(([display_name, category, status, age], task) => ({
      id: `0f1e2d3c-0016-4b5a-8c9d-0e1f2a3b4c0${task + 1}`,
      display_name,
      category,
      status,
      assignees: [admin],
      created_at: daysAgo(age),
      due_date: daysAgo(age - 14),
      resolved_at: status === "PENDING" ? null : daysAgo(age - 3),
      readAt,
    })),
    roles: ["Organization admin", "Payroll admin", "Hiring manager", "Viewer"].map(
      (name, role) => ({ id: BigInt(301 + role), name, scope: "organization", readAt }),
    ),
    working_locations: ["Remote", "London office", "Berlin office"].map((name, location) => ({
      id: BigInt(41 + location),
      name,
      readAt,
    })),
    worker_relation_types: (
      [
        ["Manager", "Direct report", true],
        ["Mentor", "Mentee", false],
      ] as const
    ).map(([parent_name, child_name, is_default], relation) => ({
      id: `0f1e2d3c-0017-4b5a-8c9d-0e1f2a3b4c0${relation + 1}`,
      parent_name,
      child_name,
      is_default,
      readAt,
    })),
    time_tracking_shift_rates: shiftRates.map(([external_id, name, type, value]) => ({
      external_id,
      name,
      type,
      value,
      created_at: founded,
      updated_at: founded,
      readAt,
    })),
    refund_breakdowns: (
      [
        ["Credit for an overpaid invoice", "-240.00"],
        ["Credit for a cancelled fee", "-80.00"],
      ] as const
    ).map(([label, amount], line) => {
      const id = `e5f6a7b8-0018-4c1d-8e2f-3a4b5c6d7e0${line + 1}`;
      const statement = "e5f6a7b8-0010-4c1d-8e2f-3a4b5c6d7e01";
      return {
        key: `${statement}:${id}`,
        refund_statement_id: statement,
        id,
        label,
        amount,
        currency: "USD",
        contract_id: null,
        original_invoice_id: null,
        readAt,
      };
    }),
    payroll_groups: gpEntities.map((entity) => ({
      legal_entity_id: legalEntities[entity][0],
      id: `pg-${entity}`,
      name: `${legalEntities[entity][2]} monthly payroll`,
      is_active: true,
      regular_cycle_cadence: "MONTHLY",
      calendars: [
        {
          id: `pg-${entity}-${now.getUTCFullYear()}`,
          calendar_type: "REGULAR",
          values: JSON.stringify({ cutoff_day: 15, pay_day: 28 }),
        },
      ],
      readAt,
    })),
    it_policies: (
      [
        ["Standard laptop", true],
        ["Engineering laptop", false],
      ] as const
    ).map(([name, is_default], policy) => ({
      id: `0f1e2d3c-0019-4b5a-8c9d-0e1f2a3b4c0${policy + 1}`,
      name,
      is_default,
      readAt,
    })),
    contract_templates: ["Contractor agreement", "Statement of work"].map((title, template) => ({
      id: `0f1e2d3c-0020-4b5a-8c9d-0e1f2a3b4c0${template + 1}`,
      title,
      readAt,
    })),
    payment_policies: [
      {
        id: "0f1e2d3c-0021-4b5a-8c9d-0e1f2a3b4c01",
        name: "Monthly, paid on the 5th",
        scale: "CALENDAR_MONTH",
        end_day: 31,
        end_type: "DAY_OF_MONTH",
        due_days: 5,
        due_type: "REGULAR",
        should_pay_before_weekends: true,
        readAt,
      },
    ],
    contract_termination_reasons: (
      [
        ["Resignation", "MOST_COMMON"],
        ["End of project", "COMMON"],
        ["Performance", "LESS_COMMON"],
      ] as const
    ).map(([name, frequency], reason) => ({
      id: `0f1e2d3c-0022-4b5a-8c9d-0e1f2a3b4c0${reason + 1}`,
      name,
      frequency,
      created_at: founded,
      updated_at: founded,
      readAt,
    })),
  };
};

/** Hiring setup: openings, hiring teams and the lookups the ATS uses. */
// Swaps the job ID's last two digits for the stage and job numbers.
const stageId = (job: string, stage: number) =>
  `${job.replace("0007", "0033").slice(0, -2)}${stage}${job.slice(-1)}`;

const hiringRows = (context: Demo.DemoContext): Partial<SetupRows> => {
  const { now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const since = daysAgo(400);
  const dates = { created_at: since, updated_at: since, readAt };

  return {
    ats_openings: atsJobs.map(([id, title, department], job) => ({
      id: id.replace("0007", "0023"),
      title,
      status: job === 3 ? "FILLED" : "OPEN",
      job_ids: [id],
      team: {
        id: teams[departments[department][2]][0],
        name: teams[departments[department][2]][1],
      },
      location_id: atsLocation,
      opening_prefix: "OPN",
      opening_numeric_id: 101 + job,
      opening_type_slug: "NEW_HIRE",
      opened_at: daysAgo(200 - job * 30),
      filled_at: job === 3 ? daysAgo(20) : null,
      created_at: daysAgo(210 - job * 30),
      updated_at: daysAgo(job * 5 + 1),
      readAt,
    })),
    ats_hiring_members: atsJobs.map(([id], job) => {
      const manager = job % managers.length;
      return {
        id: id.replace("0007", "0024"),
        job_id: id,
        first_name: managers[manager][1],
        last_name: managers[manager][2],
        work_email: managerEmail(manager),
        role_name: "Hiring manager",
        hris_organization_user_id: managers[manager][0],
        created_at: daysAgo(210 - job * 30),
        readAt,
      };
    }),
    ats_tags: ["Strong portfolio", "Referral", "Relocation needed"].map((label, tag) => ({
      id: `0f1e2d3c-0025-4b5a-8c9d-0e1f2a3b4c0${tag + 1}`,
      label,
      tag_group_slug: "CANDIDATE",
      archived_at: tag === 2 ? daysAgo(30) : null,
      ...dates,
    })),
    ats_job_boards: (
      [
        ["INTERNAL_CAREER_PAGE", "ENABLED"],
        ["LINKEDIN", "ENABLED"],
      ] as const
    ).map(([type_enum, status_enum], board) => ({
      id: `0f1e2d3c-0026-4b5a-8c9d-0e1f2a3b4c0${board + 1}`,
      type_enum,
      status_enum,
      settings_json: null,
      ...dates,
    })),
    ats_reasons: (
      [
        ["Not enough experience", "CANDIDATE_ARCHIVATION", "QUALIFICATION"],
        ["Accepted another offer", "OFFER_REJECTION", "COMPENSATION"],
        ["Position filled", "JOB_CLOSURE", null],
        ["Candidate unavailable", "INTERVIEW_CANCELLATION", null],
      ] as const
    ).map(([label, reason_group_slug, subgroup_slug], reason) => ({
      id: `0f1e2d3c-0027-4b5a-8c9d-0e1f2a3b4c0${reason + 1}`,
      label,
      reason_group_slug,
      subgroup_slug,
      ...dates,
    })),
    ats_departments: departments.map(([id, name]) => ({
      id: id.replace("0001", "0028"),
      name,
      ...dates,
    })),
    ats_locations: [
      {
        id: atsLocation,
        name: "Remote, Europe",
        country_code: null,
        location_group: { id: "0f1e2d3c-0029-4b5a-8c9d-0e1f2a3b4c01", name: "Remote" },
        ...dates,
      },
    ],
    ats_teams: teams.map(([id, name]) => ({
      id: id.replace("5a8d7e10", "7c0f9a32"),
      name,
      path: name,
      parent_team_id: null,
      organization_id: organizationId,
      department_teams: [],
      ...dates,
    })),
    ats_employment_types: atsEmploymentTypes.map(([id, name]) => ({ id, name, ...dates })),
    ats_application_sources: (
      [
        ["linkedin", "LinkedIn"],
        ["referral", "Referral"],
        ["careers_page", "Careers page"],
      ] as const
    ).map(([slug, name], source) => ({
      id: `0f1e2d3c-0030-4b5a-8c9d-0e1f2a3b4c0${source + 1}`,
      slug,
      name,
      ...dates,
    })),
    ats_interview_plan_stages: atsJobs.flatMap(([id], job) =>
      (
        [
          ["New lead", "new_lead", "LEAD"],
          ["Application review", "application_review", "ACTIVE"],
          ["Interview", null, "ACTIVE"],
          ["Offer", "offer", "ACTIVE"],
          ["Hired", "hired", "COMPLETED"],
        ] as const
      ).map(([name, default_type_slug, category_type_slug], stage) => ({
        key: `${id}:${stageId(id, stage)}`,
        id: stageId(id, stage),
        name,
        job_id: id,
        position_number: stage + 1,
        default_type_slug,
        interview_plan_id: id.replace("0007", "0031"),
        category_type_slug,
        current_applications_count: job === 3 ? 0 : 6 - stage,
        reached_applications_count: 40 - stage * 9 - job,
        readAt,
      })),
    ),
    vms_requisitions: (
      [
        ["Data engineers for the reporting rebuild", "ACTIVE", 2, 90],
        ["QA testers for the mobile launch", "CLOSED", 3, 240],
      ] as const
    ).map(([title, status, quantity, age], request) => ({
      id: `0f1e2d3c-0032-4b5a-8c9d-0e1f2a3b4c0${request + 1}`,
      title,
      status,
      quantity,
      currency: "USD",
      rate_min: 45,
      rate_max: 70,
      rate_scale: "HOURLY",
      locations: ["PT", "PL"],
      work_mode: "REMOTE",
      contract_type: "CONTRACTOR",
      approval_status: "APPROVED",
      start_date: daysAgo(age - 30),
      close_reason: status === "CLOSED" ? "Positions filled" : null,
      total_vendors: 2,
      candidate_count: 9 - request * 2,
      total_hired_candidates: status === "CLOSED" ? quantity : 0,
      created_at: daysAgo(age),
      updated_at: daysAgo(age - 40),
      readAt,
    })),
  };
};
