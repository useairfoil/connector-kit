import type { Demo } from "@useairfoil/connector-kit";

import {
  atsJobPosting,
  atsJobs,
  clock,
  day,
  feedbackForm,
  legalEntities,
  managerEmail,
  managers,
  type Rows,
  shiftRates,
} from "./shared";
import { isEmployee, type Worker } from "./worker";

const plan = "2024 Equity Incentive Plan";
const sourceFile = "9f8e7d6c-0011-4b5a-8c9d-0e1f2a3b4c01";
const dataset = "9f8e7d6c-0012-4b5a-8c9d-0e1f2a3b4c01";

/** Hiring through the ATS, equity for some employees, and a work laptop. */
export const extrasRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const job = atsJobs.findIndex(([, , department]) => department === worker.department);
  // Hires of the last year with an open job came through the ATS.
  const hired = job >= 0 && worker.start > daysAgo(365);
  const applied = new Date(worker.start.getTime() - 60 * 86_400_000);
  const candidateId = faker.string.uuid();
  const applicationId = faker.string.uuid();
  const numericId = 70_000 + worker.index;
  // Only for hires, who have a job.
  const application = () => ({
    id: applicationId,
    job: { id: atsJobs[job][0], title: atsJobs[job][1] },
    candidate: {
      id: candidateId,
      email: worker.personalEmail,
      first_name: worker.firstName,
      last_name: worker.lastName,
    },
  });
  const offered = new Date(worker.start.getTime() - 30 * 86_400_000);

  const granted =
    isEmployee(worker) && worker.started && faker.datatype.boolean({ probability: 0.4 });
  const grantDate = day(worker.start);
  const grantName = `G-${String(worker.index + 1).padStart(4, "0")}`;
  const shares = faker.number.int({ min: 2, max: 20 }) * 500;
  const price = 1.25;
  const fmv = 3.4;
  const hrisId = 900_000 + worker.index;
  const employeeNumber = `E${hrisId}`;
  const vested = Math.floor((shares * Math.min(48, worker.months)) / 48);
  const common = {
    row_hash: faker.string.hexadecimal({ length: 32, casing: "lower", prefix: "" }),
    plan_name: plan,
    grant_date: grantDate,
    grant_name: grantName,
    grant_price: price,
    source_file_id: sourceFile,
    last_seen_dataset_id: dataset,
    occurrence_index: 0,
    employee_grant_number: grantName,
    created_at: worker.start,
    updated_at: daysAgo(3),
    readAt,
  };
  const laptop = faker.helpers.arrayElement([
    ["MacBook Pro 14", "Apple", "macOS"],
    ["ThinkPad X1 Carbon", "Lenovo", "Windows"],
  ] as const);
  const person = {
    emails: [worker.email],
    address: {
      id: faker.string.uuid(),
      type: "DELIVERY",
      line1: faker.location.streetAddress(),
      line2: null,
      city: faker.location.city(),
      state: null,
      post_code: faker.location.zipCode(),
      country: worker.country,
      is_valid: true,
      phone_number: null,
      date_of_birth: null,
      delivery_instructions: null,
    },
    first_name: worker.firstName,
    last_name: worker.lastName,
    hris_profile_id: worker.personId,
  };

  return {
    ats_candidates: hired
      ? [
          {
            id: candidateId,
            numeric_id: numericId,
            first_name: worker.firstName,
            last_name: worker.lastName,
            email: worker.personalEmail,
            country_code: worker.country,
            source: faker.helpers.arrayElement(["linkedin", "referral", "careers_page"]),
            created_at: applied,
            updated_at: worker.start,
            total_applications_count: 1,
          },
        ]
      : [],
    ats_applications: hired
      ? [
          {
            id: applicationId,
            numeric_id: numericId,
            job: { id: atsJobs[job][0], title: atsJobs[job][1] },
            job_posting: { id: atsJobPosting(job), title: atsJobs[job][1] },
            created_at: applied,
            updated_at: worker.start,
            hired_at: new Date(worker.start.getTime() - 25 * 86_400_000),
            moved_to_current_stage_at: new Date(worker.start.getTime() - 25 * 86_400_000),
            source_slug: "careers_page",
          },
        ]
      : [],
    ats_interviews: hired
      ? ["Screening call", "Team interview"].map((title, round) => {
          const starts = new Date(applied.getTime() + (round + 1) * 10 * 86_400_000);
          return {
            id: faker.string.uuid(),
            application: application(),
            status_enum: "COMPLETED",
            has_happened: true,
            starts_at: starts,
            ends_at: new Date(starts.getTime() + 45 * 60_000),
            timezone: "Europe/London",
            application_activity: { interview_title: title, length_in_minutes: 45 },
            application_activity_id: `${applicationId}-a${round + 1}`,
            created_by_hris_organization_user_id: managers[worker.manager][0],
            created_at: applied,
            updated_at: starts,
          };
        })
      : [],
    ats_feedback: hired
      ? ["Screening call", "Team interview"].map((title, round) => {
          const submitted = new Date(applied.getTime() + ((round + 1) * 10 + 1) * 86_400_000);
          return {
            id: faker.string.uuid(),
            status: "SUBMITTED",
            reviewer: {
              participant_hris_organization_user_id: managers[worker.manager][0],
              reviewer_profile: {
                type: "CLIENT",
                full_name: `${managers[worker.manager][1]} ${managers[worker.manager][2]}`,
                work_email: managerEmail(worker.manager),
              },
            },
            application: { ...application(), current_application_interview_plan_stage: null },
            activity_type: "INTERVIEW_SCHEDULING",
            feedback_form: { id: feedbackForm, title: `${title} scorecard` },
            form_responses: [
              {
                question_text: "What stood out?",
                question_type: "TEXT",
                answer: JSON.stringify(
                  faker.helpers.arrayElement([
                    "Clear thinking and good questions.",
                    "Strong portfolio, well explained.",
                    "Knows the domain well.",
                  ]),
                ),
              },
            ],
            scheduled_interview: null,
            interview_plan_stage: null,
            overall_recommendation: null,
            application_activity_id: `${applicationId}-a${round + 1}`,
            application_interview_plan_stage_id: null,
            submitted_at: submitted,
            created_at: applied,
            updated_at: submitted,
          };
        })
      : [],
    ats_offers: hired
      ? [
          {
            id: faker.string.uuid(),
            application: application(),
            job_title: atsJobs[job][1],
            offer_status: "ACCEPTED",
            worker_type: worker.kind === "contractor" ? "CONTRACTOR" : "EMPLOYEE",
            country_code: worker.country,
            compensation_amount: worker.rate,
            compensation_currency: worker.currency,
            compensation_period_slug:
              worker.type === "pay_as_you_go_time_based" ? "hourly" : "monthly",
            start_date: worker.start,
            sent_at: offered,
            replied_at: new Date(offered.getTime() + 3 * 86_400_000),
            created_at: offered,
            updated_at: new Date(offered.getTime() + 3 * 86_400_000),
            readAt,
          },
        ]
      : [],
    ...workRows(worker, context),
    equity_grants: granted
      ? [
          {
            id: faker.string.uuid(),
            grant_name: grantName,
            grant_date: grantDate,
            grant_status: "ACTIVE",
            quantity: shares,
            vested_quantity: vested,
            exercise_price: price,
            exercise_price_currency: "USD",
            fmv_when_granted: fmv,
            grant_currency: "USD",
            value: shares * fmv,
            vesting_length: 48,
            cliff_period: 12,
            vesting_start_date: grantDate,
            equity_grant_type: "ISO",
            hris_profile: {
              id: worker.personId,
              email: worker.email,
              first_name: worker.firstName,
              last_name: worker.lastName,
              job_title: worker.jobTitle,
            },
            readAt,
          },
        ]
      : [],
    equity_awards: granted
      ? [
          {
            ...common,
            id: faker.string.uuid(),
            first_name: worker.firstName,
            last_name: worker.lastName,
            award_name: "Stock option",
            employee_type: "Employee",
            employee_number: employeeNumber,
            hris_profile_id: hrisId,
            grant_quantity: shares,
            total_fmv: shares * fmv,
            total_exercise_price: shares * price,
            fmv_per_share_at_grant_date: fmv,
            vest_schedule_name: "4 years, 1 year cliff",
            vesting_start_date: grantDate,
          },
        ]
      : [],
    equity_participants: granted
      ? [
          {
            id: faker.string.uuid(),
            row_hash: common.row_hash,
            full_name: worker.fullName,
            email: worker.personalEmail,
            company_email: worker.email,
            hire_date: grantDate,
            employee_number: employeeNumber,
            hris_profile_id: hrisId,
            organization_name: legalEntities[worker.entity][1],
            home_address_country: worker.country,
            current_employment: "Active",
            source_file_id: sourceFile,
            last_seen_dataset_id: dataset,
            account_activation_date: worker.start,
            created_at: worker.start,
            updated_at: daysAgo(3),
            readAt,
          },
        ]
      : [],
    equity_option_ledger: granted
      ? [
          {
            ...common,
            id: faker.string.uuid(),
            first_name: worker.firstName,
            last_name: worker.lastName,
            middle_name: "",
            grant_type: "ISO",
            employee_number: employeeNumber,
            hris_profile_id: hrisId,
            no_of_shares_granted: shares,
            no_of_shares_vested: vested,
            no_of_shares_unvested: shares - vested,
            shares_outstanding: shares,
            outstanding_vested: vested,
            outstanding_unvested: shares - vested,
            outstanding_exercisable: vested,
            exercise_price_per_share: price,
            fmv_per_share_at_grant_date: fmv,
            vesting_start_date: grantDate,
            vesting_schedule: "4 years, 1 year cliff",
          },
        ]
      : [],
    equity_valuations: granted
      ? [
          {
            ...common,
            id: faker.string.uuid(),
            award_type: "ISO",
            market_price: fmv,
            fair_value_per_share: 1.9,
            original_granted: shares,
            expected_life: 6.08,
            volatility_percent: 55,
            risk_free_rate_percent: 4.1,
            dividend_yield_percent: 0,
            forfeiture_rate_percent: 10,
            valuation_type: "Black-Scholes",
            expense_valuation_model: "Black-Scholes",
            amortization_method: "Straight-line",
          },
        ]
      : [],
    equity_expenses: granted
      ? [
          {
            ...common,
            id: faker.string.uuid(),
            award_type: "ISO",
            employee_number: employeeNumber,
            hris_profile_id: hrisId,
            base_shares: shares,
            fair_value_per_share: 1.9,
            base_expense: shares * 1.9,
            total_estimated_expense: shares * 1.9 * 0.9,
            forfeiture_rate_percent: 10,
            valuation_status: "VALUED",
          },
        ]
      : [],
    equity_amortizations: granted
      ? [
          {
            ...common,
            id: faker.string.uuid(),
            award_type: "ISO",
            employee_number: employeeNumber,
            hris_profile_id: hrisId,
            fair_value_per_share: 1.9,
            total_estimated_expense: shares * 1.9 * 0.9,
            within_period_total_expense_accrued: Math.round((shares * 1.9 * 0.9) / 48),
            period_end_life_to_date_total_shares_accrued: vested,
            valuation_status: "VALUED",
          },
        ]
      : [],
    equity_exercises:
      granted && vested > 0 && faker.datatype.boolean({ probability: 0.2 })
        ? [
            {
              id: faker.string.uuid(),
              plan_name: plan,
              grant_name: grantName,
              grant_date: grantDate,
              grant_type: "ISO",
              employee_number: employeeNumber,
              employee_grant_number: grantName,
              hris_profile_id: hrisId,
              exercise_date: day(daysAgo(15)),
              shares_exercised_total: vested,
              shares_exercised_vested: vested,
              shares_exercised_unvested: 0,
              exercise_price: price,
              fmv_per_unit: fmv,
              cost_of_options: vested * price,
              exercise_gain: vested * (fmv - price),
              currency: "USD",
              updated_at: daysAgo(15),
              readAt,
            },
          ]
        : [],
    it_assets: isEmployee(worker)
      ? [
          {
            id: faker.string.uuid(),
            public_id: `AST-${10_000 + worker.index}`,
            status: worker.end ? "returned" : "assigned",
            grade: "new",
            product: { id: laptop[0], name: laptop[0], brand: laptop[1], category: "laptop" },
            location: worker.country,
            ownership: { name: "Northwind Labs", type: "company" },
            assigned_user: person,
            purchase_date: day(new Date(worker.start.getTime() - 14 * 86_400_000)),
            serial_number: faker.string.alphanumeric({ length: 12, casing: "upper" }),
            purchase_value: {
              amount: laptop[1] === "Apple" ? "2199.00" : "1749.00",
              currency: "USD",
            },
            keyboard_layout: worker.country === "DE" ? "German" : "US",
            operating_system: laptop[2],
            assigned_warehouse: null,
            created_at: worker.start,
            updated_at: worker.end ?? worker.start,
            readAt,
          },
        ]
      : [],
    it_orders: isEmployee(worker)
      ? [
          {
            id: faker.string.uuid(),
            public_id: `ORD-${10_000 + worker.index}`,
            status: worker.started ? "delivered" : "shipped",
            user: person,
            order_items: [],
            created_at: new Date(worker.start.getTime() - 14 * 86_400_000),
            updated_at: worker.started ? worker.start : now,
            readAt,
          },
        ]
      : [],
  };
};

/** Shifts of Global Payroll staff, and visa cases of some EOR staff. */
const workRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const visa = worker.kind === "eor" && faker.datatype.boolean({ probability: 0.15 });
  const caseId = faker.string.uuid();
  const opened = new Date(worker.start.getTime() - 45 * 86_400_000);
  const at = (date: Date, time: string) => ({
    date: day(date),
    time,
    is_rest_day: false,
    is_public_holiday: false,
  });

  return {
    time_tracking_shifts:
      worker.kind === "global_payroll" && worker.started && !worker.end
        ? Array.from({ length: 5 }, (_, shift) => {
            const date = daysAgo(shift + 1);
            const overtime = shift === 0;
            const hours = overtime ? 10 : 8;
            return {
              external_id: `shift-${worker.contractId}-${day(date)}`,
              contract_id: worker.contractId,
              shift_type: "REGULAR",
              description: overtime ? "Month-end close" : "Regular shift",
              date_of_work: day(date),
              meta: {
                start: at(date, "09:00"),
                end: at(date, overtime ? "20:00" : "18:00"),
                breaks: [],
              },
              summary: {
                time_unit: "HOUR",
                time_amount: hours,
                total_break_hours: 1,
                payable_break_hours: 0,
                total_payable_hours: hours,
                shift_duration_hours: hours + 1,
                shift_rate_external_id: shiftRates[overtime ? 1 : 0][0],
              },
              created_at: date,
              updated_at: date,
              readTime: readAt,
            };
          })
        : [],
    immigration_cases: visa
      ? [
          {
            id: caseId,
            status: worker.started ? "CLOSED" : "OPEN",
            closure: worker.started ? { note: null, reason: "Visa granted" } : null,
            process: {
              id: faker.string.uuid(),
              name: worker.started ? "Visa issued" : "Document collection",
              status: { id: null, name: worker.started ? "Done" : "In progress" },
            },
            applicant: { id: worker.personId, name: worker.fullName },
            case_type: { id: "0f1e2d3c-0031-4b5a-8c9d-0e1f2a3b4c01", name: "Work permit" },
            created_at: opened,
            updated_at: worker.started ? worker.start : daysAgo(2),
            readAt,
          },
        ]
      : [],
    immigration_notes: visa
      ? (
          [
            ["Passport copy received.", 3],
            ["Application filed with the immigration office.", 12],
          ] as const
        ).map(([message, days]) => ({
          case_id: caseId,
          id: faker.string.uuid(),
          message,
          note_type: "CLIENT_SHARED",
          created_at: new Date(opened.getTime() + days * 86_400_000),
          readAt,
        }))
      : [],
  };
};
