import type { Demo } from "@useairfoil/connector-kit";

import { clock, domain, kind, legalEntities, objectId, titles, dayMs } from "./shared";

/** What every area of a group needs to know about its worker. */
export const makeWorker = (index: number, context: Demo.DemoContext) => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const id = (kindId: number, n = 0) => objectId(kindId, index * 100 + n);
  const workerId = id(kind.worker);
  const userId = id(kind.user);
  const title = faker.number.int({ max: titles.length - 1 });
  const [titleName, department, hourly] = titles[title];
  const uk = !hourly && faker.datatype.boolean({ probability: 0.2 });
  const entity = uk ? 1 : 0;
  const currency = legalEntities[entity][2];
  const location = hourly ? 1 : uk ? 2 : 0;
  const costCenter = hourly ? 2 : department === 2 ? 1 : 0;
  const startDate = daysAgo(faker.number.int({ min: 30, max: 1400 }));
  const created = new Date(startDate.getTime() - 14 * dayMs);
  const updated = daysAgo(faker.number.int({ min: 0, max: 20 }));
  const terminated = faker.datatype.boolean({ probability: 0.08 });
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const fullName = `${firstName} ${lastName}`;
  const workEmail = `${firstName}.${lastName}${index}@${domain}`.toLowerCase();
  // The first five workers manage the rest. The first one manages them.
  const manager = index === 0 ? null : index < 5 ? 0 : index % 5;
  const managerId = manager === null ? null : objectId(kind.worker, manager * 100);
  const stamps = { created_at: created, updated_at: updated };
  const yearly = hourly
    ? faker.number.int({ min: 19, max: 26 }) * 2080
    : faker.number.int({ min: 70, max: 190 }) * 1000;
  const money = (value: number) => ({ currency_type: currency, value: value.toFixed(2) });
  return {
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
    updated,
    terminated,
    firstName,
    lastName,
    fullName,
    workEmail,
    managerId,
    stamps,
    yearly,
    money,
  };
};

export type Worker = ReturnType<typeof makeWorker>;
