import type { Demo } from "@useairfoil/connector-kit";

import { extrasRows } from "./extras";
import {
  clock,
  costCenters,
  day,
  kind,
  legalEntities,
  objectId,
  type Rows,
  time,
  dayMs,
} from "./shared";
import { timeRows } from "./time";
import { makeWorker, type Worker } from "./worker";

/**
 * One group is one worker: their user, pay, job codes, leave, hiring record,
 * time worked if hourly, laptop, app accounts, sign-ins and spend.
 */
export const workerRows = (index: number, context: Demo.DemoContext): Rows => {
  const worker = makeWorker(index, context);
  return {
    ...profileRows(worker, context),
    ...timeRows(worker, context),
    ...extrasRows(worker, context),
  };
};

const profileRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker } = context;
  const { daysAgo } = clock(context);
  const {
    index,
    readAt,
    id,
    workerId,
    userId,
    title,
    titleName,
    department,
    hourly,
    uk,
    entity,
    location,
    costCenter,
    startDate,
    created,
    terminated,
    firstName,
    lastName,
    fullName,
    workEmail,
    managerId,
    yearly,
    money,
    stamps,
  } = worker;
  const jobAssignment = id(kind.row, 1);

  return {
    workers: [
      {
        ...stamps,
        id: workerId,
        user_id: userId,
        number: 1000 + index,
        work_email: workEmail,
        personal_email: `${firstName}.${lastName}@mail.example`.toLowerCase(),
        status: terminated ? "TERMINATED" : "ACTIVE",
        country: legalEntities[entity][1],
        legal_entity_id: objectId(kind.legalEntity, entity),
        department_id: objectId(kind.department, department),
        employment_type_id: objectId(kind.employmentType, hourly ? 1 : 0),
        job_function_id: objectId(kind.jobFunction, Math.min(department, 3)),
        level_id: objectId(kind.level, faker.number.int({ max: 3 })),
        manager_id: managerId,
        title: titleName,
        start_date: day(startDate),
        end_date: terminated ? day(daysAgo(faker.number.int({ min: 1, max: 25 }))) : null,
        termination_details: terminated ? { type: "VOLUNTARY", reason: "New opportunity" } : null,
        is_manager: index < 5,
        compensation_id: id(kind.compensation),
        location: { type: "WORK", work_location_id: objectId(kind.workLocation, location) },
        overtime_exemption: hourly ? "NON_EXEMPT" : "EXEMPT",
        teams_id: [objectId(kind.team, department === 2 ? 2 : hourly ? 3 : 0)],
        business_partners_id: [],
        custom_fields: JSON.stringify([
          {
            id: objectId(kind.customField, 0),
            name: "T-shirt size",
            type: "SELECT",
            value: faker.helpers.arrayElement(["S", "M", "L", "XL"]),
          },
        ]),
      },
    ],
    users: [
      {
        ...stamps,
        id: userId,
        active: !terminated,
        username: workEmail,
        display_name: fullName,
        name: { given_name: firstName, family_name: lastName, formatted: fullName },
        emails: [{ type: "WORK", value: workEmail, display: workEmail }],
        locale: uk ? "en-GB" : "en-US",
        timezone: uk ? "Europe/London" : hourly ? "America/Los_Angeles" : "America/Chicago",
        number: String(1000 + index),
      },
    ],
    compensations: [
      {
        ...stamps,
        id: id(kind.compensation),
        worker_id: workerId,
        payment_type: hourly ? "HOURLY" : "SALARIED",
        annual_compensation: money(yearly),
        monthly_compensation: money(yearly / 12),
        weekly_compensation: money(yearly / 52),
        hourly_wage: money(yearly / 2080),
        target_annual_bonus_percent: hourly ? 0 : 10,
        salary_effective_date: day(startDate),
      },
    ],
    compensation_bands_details: [
      {
        ...stamps,
        id: id(kind.row, 2),
        worker_id: workerId,
        internal_job_code: `${titleName.split(" ")[0].toUpperCase()}-${index % 4}`,
      },
    ],
    company_legal_entity_workers: [
      {
        ...stamps,
        id: workerId,
        company_entity_id: objectId(kind.legalEntity, entity),
        status: terminated ? "TERMINATED" : "ACTIVE",
        readAt,
      },
    ],
    supergroup_members: terminated
      ? []
      : [
          {
            ...stamps,
            id: id(kind.row, 3),
            group_id: objectId(kind.supergroup, 0),
            key: `${objectId(kind.supergroup, 0)}:${id(kind.row, 3)}`,
            worker_id: workerId,
            full_name: fullName,
            work_email: workEmail,
            readAt,
          },
        ],
    business_partners:
      title === 4
        ? [
            {
              ...stamps,
              id: id(kind.row, 4),
              worker_id: workerId,
              business_partner_group_id: objectId(kind.partnerGroup, 0),
              client_group_id: objectId(kind.supergroup, 0),
              readAt,
            },
          ]
        : [],
    job_assignments: [
      {
        ...stamps,
        id: jobAssignment,
        worker_id: workerId,
        job_code_id: objectId(kind.jobCode, costCenter),
        base_pay_rate: yearly / 2080,
        job_pay_rate: hourly ? 24 : null,
        job_pay_rate_exceptions_id: hourly ? [objectId(kind.payRateException, 0)] : [],
        readAt,
      },
    ],
    job_assignment_change_logs: [
      {
        id: id(kind.row, 5),
        job_assignment_id: jobAssignment,
        key: `${jobAssignment}:${id(kind.row, 5)}`,
        created_at: startDate,
        updated_at: startDate,
        effective_from_date: day(startDate),
        reason: "New hire",
        attribute_changes: [
          {
            attribute_name: "job_code_id",
            old_attribute_value: "null",
            new_attribute_value: JSON.stringify(objectId(kind.jobCode, costCenter)),
          },
        ],
        readAt,
      },
    ],
    scheduled_job_assignments:
      index % 10 === 3
        ? [
            {
              ...stamps,
              id: id(kind.row, 6),
              worker_id: workerId,
              change_type: "ASSIGN",
              job_code_id: objectId(kind.jobCode, 0),
              job_code_name: costCenters[0],
              job_dimension_id: objectId(kind.jobDimension, 0),
              job_dimension_name: "Cost center",
              effective_from: time(daysAgo(-14)),
              reason: "Team move",
              readAt,
            },
          ]
        : [],
    worker_time_splits: hourly
      ? [
          {
            ...stamps,
            id: id(kind.row, 7),
            worker_id: workerId,
            is_enabled: false,
            job_codes_id: [],
            splits: [],
            readAt,
          },
        ]
      : [],
    headcount_positions: [
      {
        ...stamps,
        id: id(kind.row, 8),
        position_id: `PID${100000 + index}`,
        position_type: terminated ? "CLOSED" : "ACTIVE",
        position_sub_type: terminated ? "TERMINATED" : "NEW",
        title: titleName,
        worker_id: workerId,
        department_id: objectId(kind.department, department),
        employment_type_id: objectId(kind.employmentType, hourly ? 1 : 0),
        work_location_id: objectId(kind.workLocation, location),
        priority_id: objectId(kind.priority, index % 3),
        job_requisition_id: objectId(kind.requisition, title),
        in_budget: true,
        target_start_date: day(startDate),
        current_start_date: day(startDate),
        actual_compensation: { base_pay: money(yearly) },
        teams_id: [],
        readAt,
      },
    ],
    candidates: [
      {
        id: id(kind.row, 10),
        created_at: new Date(created.getTime() - 30 * dayMs),
        updated_at: created,
        first_name: firstName,
        last_name: lastName,
        email: `${firstName}.${lastName}@mail.example`.toLowerCase(),
        timezone: uk ? "Europe/London" : "America/Chicago",
      },
    ],
    candidate_applications: [
      {
        id: id(kind.row, 11),
        created_at: new Date(created.getTime() - 30 * dayMs),
        updated_at: created,
        candidate_id: id(kind.row, 10),
        job_id: objectId(kind.requisition, title),
        applied_at: time(new Date(created.getTime() - 30 * dayMs)),
        stage: "Hired",
        status: "HIRED",
      },
    ],
  };
};
