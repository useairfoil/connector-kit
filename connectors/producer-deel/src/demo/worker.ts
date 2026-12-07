import type { Demo } from "@useairfoil/connector-kit";

import {
  clock,
  countries,
  departments,
  domain,
  jobTitles,
  legalEntities,
  managers,
  seniorities,
} from "./shared";

export type Kind = "contractor" | "eor" | "global_payroll";

const contractorTypes = [
  { value: "ongoing_time_based", weight: 4 },
  { value: "pay_as_you_go_time_based", weight: 3 },
  { value: "milestones", weight: 2 },
  { value: "payg_tasks", weight: 1 },
] as const;

const contractorCountries = ["PT", "PL", "BR", "IN"] as const;
const eorCountries = ["PT", "PL", "BR"] as const;

/** One worker and the facts every table of their group shares. */
export const makeWorker = (index: number, context: Demo.DemoContext) => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);

  const kind = faker.helpers.weightedArrayElement<Kind>([
    { value: "contractor", weight: 5 },
    { value: "eor", weight: 3 },
    { value: "global_payroll", weight: 2 },
  ]);
  const type =
    kind === "contractor" ? faker.helpers.weightedArrayElement([...contractorTypes]) : kind;
  // Global Payroll runs on our own UK and German entities. The rest are hired
  // through the US entity.
  const entity = kind === "global_payroll" ? faker.helpers.arrayElement([1, 2]) : 0;
  const country =
    kind === "global_payroll"
      ? legalEntities[entity][2]
      : faker.helpers.arrayElement(kind === "eor" ? eorCountries : contractorCountries);
  const currency =
    kind === "contractor" ? "USD" : (countries.find(([code]) => code === country)?.[2] ?? "USD");
  const job = faker.number.int({ min: 0, max: jobTitles.length - 1 });
  const department = jobTitles[job][2];
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  // Some start in the next two weeks, the rest up to two years ago.
  const start = daysAgo(faker.number.int({ min: -14, max: 720 }));
  const ended = start < daysAgo(120) && faker.datatype.boolean({ probability: 0.08 });
  const end = ended ? daysAgo(faker.number.int({ min: 5, max: 90 })) : null;

  return {
    index,
    kind,
    type,
    entity,
    country,
    currency,
    contractId: `${faker.string.alphanumeric({ length: 7, casing: "lower" })}`,
    personId: faker.string.uuid(),
    workerId: String(2_400_000 + index),
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    email: faker.internet.email({ firstName, lastName, provider: domain }).toLowerCase(),
    personalEmail: faker.internet
      .email({ firstName, lastName, provider: "mail.example" })
      .toLowerCase(),
    job,
    jobTitle: jobTitles[job][1],
    department,
    departmentName: departments[department][1],
    seniority: seniorities[faker.number.int({ min: 0, max: seniorities.length - 1 })],
    manager: faker.number.int({ min: 0, max: managers.length - 1 }),
    // Monthly pay in `currency`, or the hourly rate on hourly contracts.
    rate:
      type === "pay_as_you_go_time_based"
        ? faker.number.int({ min: 35, max: 95 })
        : faker.number.int({ min: 30, max: 110 }) * 100,
    start,
    end,
    started: start <= now,
    // Months paid so far, at most six, so groups stay small.
    months: Math.max(0, Math.min(6, Math.floor((now.getTime() - start.getTime()) / 2_629_800_000))),
  };
};

export type Worker = ReturnType<typeof makeWorker>;

export const isEmployee = (worker: Worker) => worker.kind !== "contractor";

export const status = (worker: Worker) =>
  worker.end ? "terminated" : worker.started ? "in_progress" : "waiting_for_contractor_sign";
