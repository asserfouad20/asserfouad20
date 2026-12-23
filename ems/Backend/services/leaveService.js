// Backend/services/leaveService.js
// Working-day counting and leave balance calculation, shared by the leave
// and payroll controllers.
import Holiday from "../models/Holiday.js";
import Leave from "../models/Leave.js";
import { getPolicyMap, LEAVE_TYPES } from "../models/LeavePolicy.js";
import { countWorkingDays, dateKey, yearRange, DAY_MS } from "../utils/dates.js";

// Statuses that consume balance (pending requests reserve their days)
export const ACTIVE_STATUSES = ["Pending", "Approved"];

/** Set of "YYYY-MM-DD" holiday keys between two dates (inclusive). */
export async function getHolidayKeys(start, end) {
  const holidays = await Holiday.find({ date: { $gte: start, $lte: end } }).select("date");
  return new Set(holidays.map((h) => dateKey(h.date)));
}

/**
 * Working days of a leave, optionally only those inside [rangeStart, rangeEnd).
 * Uses the value stored when the leave was applied when the whole leave is counted.
 */
export function leaveDays(leave, holidayKeys, rangeStart, rangeEnd) {
  const start = new Date(leave.startDate);
  const end = new Date(leave.endDate);
  const fullyInside =
    (!rangeStart || start >= rangeStart) && (!rangeEnd || end < rangeEnd);
  if (fullyInside && typeof leave.days === "number") return leave.days;
  return countWorkingDays(start, end, holidayKeys, rangeStart, rangeEnd);
}

/**
 * Balance per leave type for one employee and calendar year:
 * { year, balances: [{ leaveType, allowance, used, pending, remaining }] }
 */
export async function computeBalance(employeeId, year) {
  const { start, end } = yearRange(year);
  const [policy, leaves, holidayKeys] = await Promise.all([
    getPolicyMap(),
    Leave.find({
      employee: employeeId,
      status: { $in: ACTIVE_STATUSES },
      startDate: { $lt: end },
      endDate: { $gte: start },
    }),
    // Leaves can start before / end after the year: include a margin
    getHolidayKeys(new Date(start.getTime() - 366 * DAY_MS), new Date(end.getTime() + 366 * DAY_MS)),
  ]);

  const totals = {};
  LEAVE_TYPES.forEach((t) => (totals[t] = { used: 0, pending: 0 }));
  leaves.forEach((l) => {
    if (!totals[l.leaveType]) return;
    const days = leaveDays(l, holidayKeys, start, end);
    if (l.status === "Approved") totals[l.leaveType].used += days;
    else totals[l.leaveType].pending += days;
  });

  return {
    year: Number(year),
    balances: LEAVE_TYPES.map((leaveType) => {
      const allowance = policy[leaveType] ?? 0;
      const { used, pending } = totals[leaveType];
      return {
        leaveType,
        allowance,
        used,
        pending,
        remaining: Math.max(0, allowance - used - pending),
      };
    }),
  };
}
