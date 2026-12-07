import type { Demo } from "@useairfoil/connector-kit";

import { extrasRows } from "./extras";
import { payRows } from "./pay";
import {
  clock,
  contractCustomField,
  day,
  departments,
  legalEntities,
  managerEmail,
  managers,
  peopleCustomField,
  type Rows,
  teams,
  timeOffPolicies,
  timeOffTypes,
} from "./shared";
import { isEmployee, makeWorker, status, type Worker } from "./worker";

/**
 * One group is one worker: their contract and profile, time off, pay, and for
 * some, hiring, equity and a laptop.
 */
export const workerRows = (index: number, context: Demo.DemoContext): Rows => {
  const worker = makeWorker(index, context);
  return {
    ...profileRows(worker, context),
    ...payRows(worker, context),
    ...extrasRows(worker, context),
  };
};

const profileRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const team = teams[departments[worker.department][2]];
  const entity = legalEntities[worker.entity];
  const created = new Date(worker.start.getTime() - 21 * 24 * 60 * 60 * 1000);
  const signed = new Date(created.getTime() + 2 * 24 * 60 * 60 * 1000);
  const scale = worker.type === "pay_as_you_go_time_based" ? "hourly" : "monthly";
  const contractStatus = status(worker);
  const budgetCode = `${team[1].slice(0, 3).toUpperCase()}-${faker.number.int({ min: 100, max: 140 })}`;
  const contract = {
    id: worker.contractId,
    type: worker.type,
    title: `${worker.jobTitle} — ${worker.fullName}`,
    status: contractStatus,
    scale,
    worker: {
      id: worker.personId,
      email: worker.email,
      full_name: worker.fullName,
      country: worker.country,
    },
    client: {
      team: { id: team[0], name: team[1] },
      legal_entity: { id: entity[0], name: entity[1] },
    },
    created_at: created,
    signatures: {
      client_signed_at: signed,
      worker_signature: worker.fullName,
      worker_signed_at: signed,
    },
    invitations: { client_email: managerEmail(worker.manager), worker_email: worker.email },
    is_archived: false,
    is_shielded: false,
    who_reports: worker.kind === "contractor" ? "contractor" : null,
    termination_date: worker.end,
    custom_fields: [{ id: contractCustomField, name: "Budget code", value: budgetCode }],
    readAt,
  };
  // Workers who left, and a few who resigned and leave in the next month.
  const offboardEnd =
    worker.end ??
    (worker.kind === "eor" && worker.started && faker.datatype.boolean({ probability: 0.05 })
      ? daysAgo(-faker.number.int({ min: 7, max: 30 }))
      : null);
  const leave =
    isEmployee(worker) && worker.started
      ? Array.from({ length: faker.number.int({ min: 0, max: 2 }) }, (_, request) => {
          const startDate = daysAgo(faker.number.int({ min: -40, max: 150 }));
          const days = faker.number.int({ min: 1, max: 5 });
          const sick = request === 1;
          const approved = new Date(Math.min(startDate.getTime(), now.getTime()) - 86_400_000);
          return {
            id: faker.string.uuid(),
            amount: String(days),
            status: "APPROVED",
            is_paid: true,
            start_date: day(startDate),
            end_date: day(new Date(startDate.getTime() + (days - 1) * 86_400_000)),
            created_at: approved,
            updated_at: approved,
            approved_at: approved,
            requested_at: approved.toISOString(),
            half_start_date: false,
            half_end_date: false,
            entitlement_unit: "DAYS",
            time_off_type_id: timeOffTypes[sick ? 1 : 0],
            time_off_type: {
              id: timeOffTypes[sick ? 1 : 0],
              name: timeOffPolicies[sick ? 1 : 0][1],
            },
            contract_oid: worker.contractId,
            recipient_profile: { hris_profile_id: worker.personId },
            description: sick ? "Flu" : faker.helpers.arrayElement(["Family trip", "Rest", ""]),
          };
        })
      : [];
  const used = leave
    .filter((request) => request.time_off_type_id === timeOffTypes[0])
    .reduce((sum, request) => sum + Number(request.amount), 0);

  return {
    contracts: [contract],
    contract_details: [
      {
        ...contract,
        client: {
          id: managers[worker.manager][0],
          email: managerEmail(worker.manager),
          full_name: `${managers[worker.manager][1]} ${managers[worker.manager][2]}`,
          team: { id: team[0], name: team[1] },
          legal_entity: { id: entity[0], name: entity[1] },
        },
        worker: {
          first_name: worker.firstName,
          last_name: worker.lastName,
          full_name: worker.fullName,
          email: worker.email,
          country: worker.country,
        },
        job_title: worker.jobTitle,
        seniority: {
          id: Number(worker.seniority[0]),
          name: worker.seniority[1],
          level: worker.seniority[2],
        },
        start_date: worker.start,
        updated_at: signed,
        special_clause: "",
        termination_date: worker.end ? day(worker.end) : "",
        compensation_details: {
          scale,
          amount: String(worker.rate),
          currency_code: worker.currency,
          frequency: "monthly",
        },
        signatures: { client_signed_at: signed, worker_signed_at: signed },
      },
    ],
    people: [
      {
        id: worker.personId,
        worker_id: worker.workerId,
        first_name: worker.firstName,
        last_name: worker.lastName,
        full_name: worker.fullName,
        emails: [
          { type: "work", value: worker.email },
          { type: "personal", value: worker.personalEmail },
        ],
        country: worker.country,
        job_title: worker.jobTitle,
        seniority: worker.seniority[1],
        start_date: day(worker.start),
        created_at: created,
        updated_at: signed,
        hiring_type: worker.kind === "global_payroll" ? "direct_employee" : worker.kind,
        hiring_status: worker.end ? "inactive" : worker.started ? "active" : "onboarding",
        department: { id: departments[worker.department][0], name: worker.departmentName },
        direct_manager: {
          id: managers[worker.manager][0],
          first_name: managers[worker.manager][1],
          last_name: managers[worker.manager][2],
          work_email: managerEmail(worker.manager),
        },
        client_legal_entity: { id: entity[0], name: entity[1] },
        readAt,
      },
    ],
    // Deel tracks workers who start soon or started in the last month.
    onboarding_tracker:
      worker.start > daysAgo(30)
        ? [
            {
              unique_id: `onb-${worker.contractId}`,
              name: worker.fullName,
              hiring_type: worker.kind,
              start_date: day(worker.start),
              contract: { id: worker.contractId, effective_date: day(worker.start) },
              invitation_sent: true,
              can_send_invitation: false,
              readAt,
            },
          ]
        : [],
    offboarding_tracker: worker.end
      ? [
          {
            unique_id: `off-${worker.contractId}`,
            name: worker.fullName,
            hiring_type: worker.kind,
            contract: { id: worker.contractId },
            offboarding_type: "RESIGNATION",
            progress: { status: "COMPLETED", reference_date: day(worker.end) },
            readAt,
          },
        ]
      : [],
    contract_custom_field_values: [
      {
        key: `${worker.contractId}:${contractCustomField}`,
        contract_id: worker.contractId,
        id: contractCustomField,
        name: "Budget code",
        type: "text",
        data: { text: budgetCode },
        readAt,
      },
    ],
    people_custom_field_values: [
      {
        key: `${worker.workerId}:${peopleCustomField}`,
        worker_id: worker.workerId,
        id: peopleCustomField,
        name: "T-shirt size",
        type: "text",
        data: { text: faker.helpers.arrayElement(["S", "M", "L", "XL"]) },
        readAt,
      },
    ],
    eor_contract_details:
      worker.kind === "eor"
        ? [
            {
              id: worker.contractId,
              name: contract.title,
              team: { id: team[0], name: team[1] },
              status: contractStatus,
              salary: String(worker.rate * 12),
              currency: worker.currency,
              employee: {
                email: worker.personalEmail,
                first_name: worker.firstName,
                last_name: worker.lastName,
                legal_name: worker.fullName,
                nationality: worker.country,
              },
              contract_type: "eor",
              employment_type: "Full-time",
              employment_country: worker.country,
              job_title_name: worker.jobTitle,
              seniority: { id: Number(worker.seniority[0]), name: worker.seniority[1] },
              start_date: worker.start,
              end_date: worker.end,
              probation_period: 90,
              work_hours_per_week: "40",
              // Employer taxes and benefits on top of pay, then Deel's fee.
              monthly_employer_cost: String(Math.round(worker.rate * 1.22)),
              monthly_eor_management_fee_usd: "599",
              created_at: created,
              updated_at: signed,
              readAt,
            },
          ]
        : [],
    eor_contract_offboarding:
      worker.kind === "eor" && offboardEnd
        ? [
            {
              id: `eoff-${worker.contractId}`,
              contract_id: worker.contractId,
              end_date: worker.end,
              desired_end_date: offboardEnd,
              is_sensitive: false,
              request_data: {
                reason: "RESIGNATION",
                end_date: offboardEnd,
                eligible_for_rehire: "YES",
              },
              created_at: new Date(offboardEnd.getTime() - 30 * 24 * 60 * 60 * 1000),
              updated_at: worker.end ?? daysAgo(2),
              readAt,
            },
          ]
        : [],
    time_off_policy_assignments: isEmployee(worker)
      ? timeOffPolicies.map(([policy]) => ({
          key: `${policy}:${worker.personId}`,
          policy_id: policy,
          name: worker.fullName,
          email: worker.personalEmail,
          work_email: worker.email,
          country: worker.country,
          worker_type: worker.kind === "eor" ? "EOR" : "HRIS_DIRECT_EMPLOYEE",
          hris_profile_id: worker.personId,
          readAt,
        }))
      : [],
    time_offs: leave,
    time_off_entitlements: isEmployee(worker)
      ? [
          {
            hris_profile_id: worker.personId,
            id: faker.string.uuid(),
            policy: {
              id: timeOffPolicies[0][0],
              name: timeOffPolicies[0][1],
              created_at: created,
              updated_at: created,
            },
            allowance: "25",
            used: String(used),
            available: String(25 - used),
            total_entitlements: "25",
            tracking_period: String(now.getUTCFullYear()),
            tracking_period_end_date: `${now.getUTCFullYear()}-12-31`,
            is_allowance_unlimited: false,
            readAt,
          },
        ]
      : [],
    time_off_events:
      isEmployee(worker) && faker.datatype.boolean({ probability: 0.06 })
        ? [
            {
              id: faker.string.uuid(),
              type: "BIRTH",
              policy_id: timeOffPolicies[2][0],
              time_off_type_id: timeOffTypes[2],
              hris_profile_id: worker.personId,
              event_details: { birth_date: day(daysAgo(faker.number.int({ min: 10, max: 120 }))) },
              created_at: daysAgo(130),
              updated_at: daysAgo(10),
              readAt,
            },
          ]
        : [],
  };
};
