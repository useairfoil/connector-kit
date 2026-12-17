import type { Demo } from "@useairfoil/connector-kit";

import {
  clock,
  company,
  costCenters,
  day,
  departments,
  domain,
  employmentTypes,
  financeCategories,
  financeVendors,
  jobFunctions,
  kind,
  leaveTypes,
  legalEntities,
  levels,
  licenseCount,
  licenseObject,
  objectId,
  type SetupRows,
  teams,
  time,
  titles,
  tracks,
  workLocations,
  hourMs,
} from "./shared";

export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { now } = context;
  const { daysAgo, monthStart } = clock(context);
  const readAt = now;
  const stamps = { created_at: monthStart(30), updated_at: monthStart(2), readAt };
  const named = <const T extends string>(kindId: number, names: ReadonlyArray<T>) =>
    names.map((name, n) => ({ ...stamps, id: objectId(kindId, n), name }));
  const entities = legalEntities.map(([name, country], n) => ({
    ...stamps,
    id: objectId(kind.legalEntity, n),
    legal_name: name,
    company_id: company.id,
    entity_level: n === 0 ? "PARENT" : "SUBSIDIARY",
    parent_id: n === 0 ? null : objectId(kind.legalEntity, 0),
    country: { code: country },
    registration_date: day(monthStart(60 - n * 12)),
  }));
  const jobDimension = objectId(kind.jobDimension, 0);
  const shift = (start: Date, hours: number) => ({
    start_time: time(start),
    end_time: time(new Date(start.getTime() + hours * hourMs)),
    shift_breaks: [],
    shift_segments: [],
  });
  const tomorrow = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 14),
  );
  return {
    companies: [
      {
        ...stamps,
        id: company.id,
        name: company.name,
        legal_name: legalEntities[0][0],
        primary_email: `ops@${domain}`,
        parent_legal_entity_id: objectId(kind.legalEntity, 0),
        legal_entities_id: entities.map(({ id }) => id),
      },
    ],
    legal_entities: entities,
    company_legal_entities: entities.map((entity, n) => ({
      ...stamps,
      id: entity.id,
      company_id: company.id,
      legal_name: entity.legal_name,
      country_code: legalEntities[n][1],
      entity_level: entity.entity_level,
      is_archived: false,
      is_eor: false,
      is_peo: false,
      is_cor: false,
      management_type: null,
    })),
    departments: departments.map(([name, parent], n) => ({
      ...stamps,
      id: objectId(kind.department, n),
      name,
      parent_id: parent === null ? null : objectId(kind.department, parent),
      reference_code: `D${100 + n}`,
      department_hierarchy_id: [
        ...(parent === null ? [] : [objectId(kind.department, parent)]),
        objectId(kind.department, n),
      ],
    })),
    teams: named(kind.team, teams).map((team) => ({ ...team, parent_id: null })),
    titles: named(
      kind.title,
      titles.map(([name]) => name),
    ),
    tracks: named(kind.track, tracks).map((track, n) => ({
      ...track,
      is_default: n === 0,
      order: n + 1,
    })),
    levels: tracks.flatMap((_, track) =>
      levels.map((name, n) => ({
        ...stamps,
        id: objectId(kind.level, track * 10 + n),
        name: `${tracks[track] === "Manager" ? "M" : ""}${name}`,
        track_id: objectId(kind.track, track),
        rank: n + 1,
        global_level: n + 1 + track,
      })),
    ),
    job_functions: named(kind.jobFunction, jobFunctions),
    employment_types: employmentTypes.map(([label, type, period], n) => ({
      ...stamps,
      id: objectId(kind.employmentType, n),
      label,
      type,
      compensation_time_period: period,
      amount_worked: "FULL-TIME",
    })),
    work_locations: workLocations.map(([name, city, region, postal, country], n) => ({
      ...stamps,
      id: objectId(kind.workLocation, n),
      name,
      address: {
        type: "WORK",
        locality: city,
        region,
        postal_code: postal,
        country,
        formatted: [city, region, postal, country].filter(Boolean).join(", "),
      },
    })),
    custom_fields: [
      {
        ...stamps,
        id: objectId(kind.customField, 0),
        name: "T-shirt size",
        type: "SELECT",
        options: ["S", "M", "L", "XL"],
        required: false,
      },
    ],
    business_partner_groups: [
      {
        ...stamps,
        id: objectId(kind.partnerGroup, 0),
        name: "HR business partners",
        domain: "HR",
        default_business_partner_id: null,
      },
    ],
    job_dimensions: [
      {
        ...stamps,
        id: jobDimension,
        name: "Cost center",
        includes_custom_location: false,
        org_attribute_associations: ["PAY_RATE"],
        roster_type: "PER_DIMENSION",
      },
    ],
    job_codes: costCenters.map((name, n) => ({
      ...stamps,
      id: objectId(kind.jobCode, n),
      job_dimension_id: jobDimension,
      name,
      external_id: name.slice(0, 6),
      is_archived: false,
      pay_rate: n === 2 ? 22.5 : null,
      pay_rate_exceptions_id: n === 2 ? [objectId(kind.payRateException, 0)] : [],
    })),
    business_structure_paths: costCenters.map((name, n) => ({
      ...stamps,
      id: objectId(kind.structurePath, n),
      name,
      job_codes_id: [objectId(kind.jobCode, n)],
      parent_id: null,
    })),
    job_pay_rate_exceptions: [
      {
        ...stamps,
        id: objectId(kind.payRateException, 0),
        job_code_id: objectId(kind.jobCode, 2),
        exception_dimension_type: "WORK_LOCATION",
        exception_dimension_id: objectId(kind.workLocation, 1),
        pay_rate: 24,
      },
    ],
    job_code_change_logs: [
      {
        id: objectId(kind.changeLog, 0),
        job_code_id: objectId(kind.jobCode, 2),
        key: `${objectId(kind.jobCode, 2)}:${objectId(kind.changeLog, 0)}`,
        created_at: monthStart(3),
        updated_at: monthStart(3),
        effective_from_date: day(monthStart(3)),
        reason: "Annual pay review",
        attribute_changes: [
          { attribute_name: "pay_rate", old_attribute_value: "21.0", new_attribute_value: "22.5" },
        ],
        readAt,
      },
    ],
    job_pay_rate_exception_change_logs: [
      {
        id: objectId(kind.changeLog, 1),
        job_pay_rate_exception_id: objectId(kind.payRateException, 0),
        key: `${objectId(kind.payRateException, 0)}:${objectId(kind.changeLog, 1)}`,
        created_at: monthStart(3),
        updated_at: monthStart(3),
        reason: "Reno market rate",
        attribute_changes: [
          { attribute_name: "pay_rate", old_attribute_value: "23.0", new_attribute_value: "24.0" },
        ],
        readAt,
      },
    ],
    location_factors: workLocations.map(([name, , , , country], n) => ({
      ...stamps,
      id: objectId(kind.locationFactor, n),
      display_name: name,
      country: { code: country },
      adjustment_factor: [100, 90, 105][n],
      labour_bucket: "Engineering",
    })),
    supergroups: [
      {
        ...stamps,
        id: objectId(kind.supergroup, 0),
        name: "All employees",
        display_name: "All employees",
        group_type: "CUSTOM",
        include_terminated: false,
        read_only: false,
      },
    ],
    headcount_priorities: named(kind.priority, ["High", "Medium", "Low"]),
    job_requisitions: titles.map(([title], n) => ({
      id: objectId(kind.requisition, n),
      created_at: monthStart(6),
      updated_at: daysAgo(n + 3),
      name: title,
      status: n === 4 ? "CLOSED" : "OPEN",
      requisition_id: `REQ-${2000 + n}`,
    })),
    leave_types: leaveTypes.map(([name, paid], n) => ({
      ...stamps,
      id: objectId(kind.leaveType, n),
      name,
      type: name.toUpperCase().replace(" ", "_"),
      is_paid: paid,
      is_managed_by_external_system: false,
    })),
    break_policies: [
      {
        ...stamps,
        id: objectId(kind.breakPolicy, 0),
        name: "Default Break policy: All Workers | Nevada",
        country_code: "US",
        is_default: true,
      },
    ],
    break_types: ["Meal break", "Rest break"].map((name, n) => ({
      ...stamps,
      id: objectId(kind.breakType, n),
      name,
      break_category: n === 0 ? "MEAL" : "REST",
      is_paid: n === 1,
      policy_id: objectId(kind.breakPolicy, 0),
    })),
    schedules: [
      {
        ...stamps,
        id: objectId(kind.schedule, 0),
        name: "Reno warehouse floor",
        settings: { timezone: "America/Los_Angeles" },
        can_edit: false,
      },
    ],
    shift_inputs: [
      {
        ...stamps,
        id: objectId(kind.shiftInput, 0),
        name: "Forklift used",
        prompt: "Did you drive a forklift this shift?",
        type: "BOOLEAN",
        country_code: "US",
      },
    ],
    unassigned_shifts: [0, 1].map((n) => ({
      id: objectId(kind.shift, n),
      created_at: daysAgo(2),
      updated_at: daysAgo(1),
      schedule_id: objectId(kind.schedule, 0),
      is_published: true,
      target_count: 2,
      assigned_count: 0,
      assigned_shift_ids: [],
      shift_data: shift(new Date(tomorrow.getTime() + n * 8 * hourMs), 8),
    })),
    software_deployments: [
      {
        ...stamps,
        id: objectId(kind.deployment, 0),
        software_id: objectId(kind.deployment, 100),
        active_group_type: "Role",
        group_id: objectId(kind.supergroup, 0),
        is_report_syncing_in_progress: false,
      },
    ],
    finance_categories: named(kind.category, financeCategories).map((row) => ({
      ...row,
      active: true,
    })),
    finance_vendors: named(kind.vendor, financeVendors).map((row) => ({
      ...row,
      is_archived: false,
    })),
    object_categories: [
      { ...stamps, id: objectId(kind.objectCategory, 0), name: "IT", description: "IT records" },
    ],
    custom_objects: [
      {
        ...stamps,
        id: objectId(kind.customObject, 0),
        api_name: licenseObject,
        name: "License",
        plural_label: "Licenses",
        category_id: objectId(kind.objectCategory, 0),
        enable_history: true,
      },
    ],
    custom_object_fields: ["name", "seats__c", "renewal_date__c"].map((apiName, n) => ({
      ...stamps,
      id: objectId(kind.objectField, n),
      key: `${licenseObject}:${objectId(kind.objectField, n)}`,
      api_name: apiName,
      name: ["Name", "Seats", "Renewal date"][n],
      custom_object: licenseObject,
      data_type: JSON.stringify({ type: ["TEXT", "NUMBER", "DATE"][n] }),
      is_standard: n === 0,
      is_unique: n === 0,
    })),
    custom_object_records: Array.from({ length: licenseCount }, (_, n) => ({
      ...stamps,
      id: `019c4efd-a27c-78ff-aeb2-7ee4becbf6${String(10 + n)}`,
      key: `${licenseObject}:019c4efd-a27c-78ff-aeb2-7ee4becbf6${String(10 + n)}`,
      custom_object: licenseObject,
      name: ["Figma", "JetBrains", "Zoom"][n],
      values: new Map([
        ["seats__c", String(25 * (n + 1))],
        ["renewal_date__c", JSON.stringify(day(daysAgo(-90 * (n + 1))))],
      ]),
    })),
  };
};
