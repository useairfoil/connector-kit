import type { Demo } from "@useairfoil/connector-kit";

import type { Worker } from "./worker";

import { clock, day, kind, leaveTypes, objectId, type Rows, time, dayMs, hourMs } from "./shared";

/** Leave, and for hourly workers their badge, time card, entries and shifts. */
export const timeRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { daysAgo, monthStart } = clock(context);
  const {
    index,
    readAt,
    id,
    workerId,
    hourly,
    costCenter,
    startDate,
    updated,
    terminated,
    managerId,
    stamps,
  } = worker;
  const shifts = hourly ? [1, 2, 3, 4, 5] : [];
  const payPeriod = {
    pay_schedule_id: objectId(kind.row, 9_000_000),
    start_date: day(daysAgo(14)),
    end_date: day(daysAgo(1)),
  };
  const timeCard = id(kind.row, 30);
  const timeEntries = shifts.map((n) => {
    const start = new Date(daysAgo(n).setUTCHours(15, 0, 0, 0));
    const end = new Date(start.getTime() + 8.5 * hourMs);
    return {
      id: id(kind.row, 30 + n),
      created_at: start,
      updated_at: end,
      worker_id: workerId,
      time_card_id: timeCard,
      status: n > 2 ? "APPROVED" : "PENDING",
      start_time: time(start),
      end_time: time(end),
      breaks: [
        {
          break_type_id: objectId(kind.breakType, 0),
          start_time: time(new Date(start.getTime() + 4 * hourMs)),
          end_time: time(new Date(start.getTime() + 4.5 * hourMs)),
        },
      ],
      job_shifts: [
        {
          start_time: time(start),
          end_time: time(end),
          job_codes_id: [objectId(kind.jobCode, costCenter)],
          is_hours_only_input: false,
        },
      ],
      shift_input_values: [
        {
          shift_input_id: objectId(kind.shiftInput, 0),
          value: JSON.stringify(faker.datatype.boolean()),
          author_id: workerId,
        },
      ],
      time_entry_summary: { duration: 8, regular_hours: 8, over_time_hours: 0 },
      pay_period: payPeriod,
    };
  });

  const vacation = faker.number.int({ min: 2, max: 18 }) * 8;
  const leave = faker.datatype.boolean({ probability: 0.4 })
    ? [daysAgo(faker.number.int({ min: -30, max: 60 }))]
    : [];
  return {
    leave_requests: leave.map((start, n) => ({
      id: id(kind.row, 20 + n),
      created_at: new Date(Math.min(start.getTime(), now.getTime()) - 7 * dayMs),
      updated_at: new Date(Math.min(start.getTime(), now.getTime()) - 6 * dayMs),
      worker_id: workerId,
      requester_id: workerId,
      reviewer_id: managerId,
      leave_type_id: objectId(kind.leaveType, 0),
      start_date: day(start),
      end_date: day(new Date(start.getTime() + 2 * dayMs)),
      status: start > now ? "PENDING" : "APPROVED",
      number_of_minutes_requested: 3 * 8 * 60,
      reason_for_leave: "Family trip",
      days_take_off: [0, 1, 2].map((d) => ({
        date: day(new Date(start.getTime() + d * dayMs)),
        number_of_minutes_taken_off: 480,
      })),
    })),
    leave_balances: leaveTypes.slice(0, 2).map((_, n) => ({
      id: id(kind.row, 25 + n),
      created_at: startDate,
      updated_at: updated,
      worker_id: workerId,
      leave_type_id: objectId(kind.leaveType, n),
      is_balance_unlimited: false,
      balance_excluding_future_requests: n === 0 ? vacation : 40,
      balance_including_future_requests: n === 0 ? vacation - leave.length * 24 : 40,
    })),
    leave_accruals: [
      {
        id: id(kind.row, 27),
        created_at: monthStart(0),
        updated_at: monthStart(0),
        worker_id: workerId,
        leave_type_id: objectId(kind.leaveType, 0),
        accrual_date: day(monthStart(0)),
        accrual_type: "ACCRUAL",
        num_hours: 6.67,
      },
    ],
    kiosk_badges: hourly
      ? [
          {
            ...stamps,
            id: id(kind.row, 28),
            badge_id: String(40000 + index),
            worker_id: workerId,
            worker_number: 1000 + index,
            is_enabled: !terminated,
            readAt,
          },
        ]
      : [],
    time_cards: hourly
      ? [
          {
            id: timeCard,
            created_at: daysAgo(14),
            updated_at: daysAgo(1),
            worker_id: workerId,
            pay_period: payPeriod,
            summary: {
              regular_hours: shifts.length * 8,
              overtime_hours: 0,
              total_hours: shifts.length * 8,
              approved_hours: 16,
              paid_hours: shifts.length * 8,
            },
          },
        ]
      : [],
    time_entries: timeEntries,
    shift_assignments: hourly
      ? [1, 2].map((n) => {
          const start = new Date(daysAgo(-n).setUTCHours(15, 0, 0, 0));
          const shift = {
            start_time: time(start),
            end_time: time(new Date(start.getTime() + 8.5 * hourMs)),
            shift_breaks: [],
            shift_segments: [],
          };
          return {
            id: id(kind.row, 40 + n),
            created_at: daysAgo(5),
            updated_at: daysAgo(4),
            schedule_id: objectId(kind.schedule, 0),
            worker_id: workerId,
            is_published: true,
            shift_data: shift,
            published_version: shift,
          };
        })
      : [],
  };
};
