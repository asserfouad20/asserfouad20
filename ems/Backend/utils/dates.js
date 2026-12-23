// Backend/utils/dates.js
// All calendar dates (attendance day, holiday, leave start/end) are stored as
// UTC midnight so the same "YYYY-MM-DD" always maps to the same instant,
// whatever time zone the server or the browser runs in.

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Weekend days as JS getUTCDay() numbers (0 = Sunday … 6 = Saturday).
 * Configure with WEEKEND_DAYS="5,6" (Fri/Sat) in .env. Default: Sat/Sun.
 */
export function getWeekendDays() {
  const raw = process.env.WEEKEND_DAYS;
  if (!raw) return [0, 6];
  const days = raw
    .split(",")
    .map((d) => Number(d.trim()))
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  return days.length ? days : [0, 6];
}

/** Parse "YYYY-MM-DD", an ISO string or a Date into a UTC-midnight Date (or null). */
export function toUTCDate(input) {
  if (input === undefined || input === null || input === "") return null;
  if (typeof input === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (m) {
      const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
      // Reject impossible dates such as 2026-02-31
      return d.getUTCMonth() === Number(m[2]) - 1 ? d : null;
    }
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** "YYYY-MM-DD" key for a Date, using its UTC calendar day. */
export function dateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

/** [start, end) UTC range for a 1-based month. */
export function monthRange(year, month) {
  const y = Number(year);
  const m = Number(month);
  return {
    start: new Date(Date.UTC(y, m - 1, 1)),
    end: new Date(Date.UTC(y, m, 1)),
  };
}

/** [start, end) UTC range for a calendar year. */
export function yearRange(year) {
  const y = Number(year);
  return { start: new Date(Date.UTC(y, 0, 1)), end: new Date(Date.UTC(y + 1, 0, 1)) };
}

/** Valid month (1-12) and year (2000-2100) check. */
export function isValidPeriod(month, year) {
  const m = Number(month);
  const y = Number(year);
  return Number.isInteger(m) && m >= 1 && m <= 12 && Number.isInteger(y) && y >= 2000 && y <= 2100;
}

/**
 * Count working days between two UTC-midnight dates, both included,
 * skipping weekends and the given holiday keys ("YYYY-MM-DD").
 * Optionally only count days that fall inside [rangeStart, rangeEnd).
 */
export function countWorkingDays(start, end, holidayKeys = new Set(), rangeStart, rangeEnd) {
  const weekend = getWeekendDays();
  let from = toUTCDate(start).getTime();
  let to = toUTCDate(end).getTime();
  if (rangeStart) from = Math.max(from, rangeStart.getTime());
  if (rangeEnd) to = Math.min(to, rangeEnd.getTime() - DAY_MS);
  let count = 0;
  for (let t = from; t <= to; t += DAY_MS) {
    const d = new Date(t);
    if (weekend.includes(d.getUTCDay())) continue;
    if (holidayKeys.has(dateKey(d))) continue;
    count += 1;
  }
  return count;
}

/** Number of whole days from start to end, both included. */
export function daySpan(start, end) {
  return Math.round((toUTCDate(end) - toUTCDate(start)) / DAY_MS) + 1;
}

export { DAY_MS };
