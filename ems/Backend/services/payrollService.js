// Backend/services/payrollService.js
// Monthly payroll calculation. Salary = basic + allowances - deductions, where
// deductions include unpaid absence: (Absent days + ½ × Half-Day days) × daily rate,
// and daily rate = basic / working days in the month (weekends & holidays excluded).
// Approved leave is paid and is not deducted.
import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import Salary from "../models/Salary.js";
import { countWorkingDays, monthRange, DAY_MS } from "../utils/dates.js";
import { getHolidayKeys } from "./leaveService.js";

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const round2 = (n) => Math.round(n * 100) / 100;

/** Salary records that already cover the given month, keyed by employee id. */
async function existingPayments(month, year) {
  const { start, end } = monthRange(year, month);
  const records = await Salary.find({
    $or: [
      { periodMonth: month, periodYear: year },
      // Older records without a period: use their pay date
      { periodMonth: { $exists: false }, payDate: { $gte: start, $lt: end } },
    ],
  }).select("employee netSalary");
  const map = new Map();
  records.forEach((r) => map.set(String(r.employee), r));
  return map;
}

/** One row per employee with the computed salary for the month. */
export async function computePayroll(month, year) {
  const { start, end } = monthRange(year, month);
  const lastDay = new Date(end.getTime() - DAY_MS);

  const [employees, holidayKeys, attendance, paid] = await Promise.all([
    Employee.find()
      .populate("userId", "name email")
      .populate("department", "dep_name")
      .sort({ employeeId: 1 }),
    getHolidayKeys(start, lastDay),
    Attendance.find({
      date: { $gte: start, $lt: end },
      status: { $in: ["Absent", "Half-Day"] },
    }).select("employee status"),
    existingPayments(month, year),
  ]);

  const workingDays = countWorkingDays(start, lastDay, holidayKeys);

  const absence = new Map();
  attendance.forEach((a) => {
    const key = String(a.employee);
    const entry = absence.get(key) || { absent: 0, halfDays: 0 };
    if (a.status === "Absent") entry.absent += 1;
    else entry.halfDays += 1;
    absence.set(key, entry);
  });

  return {
    month,
    year,
    workingDays,
    rows: employees.map((emp) => {
      const basicSalary = round2(Number(emp.salary) || 0);
      const { absent, halfDays } = absence.get(String(emp._id)) || { absent: 0, halfDays: 0 };
      const unpaidDays = absent + halfDays * 0.5;
      const dailyRate = workingDays > 0 ? basicSalary / workingDays : 0;
      const attendanceDeduction = Math.min(basicSalary, round2(dailyRate * unpaidDays));
      const existing = paid.get(String(emp._id));
      return {
        employee: emp._id,
        employeeId: emp.employeeId,
        name: emp.userId?.name || "Unknown",
        department: emp.department?.dep_name || "",
        basicSalary,
        workingDays,
        absentDays: absent,
        halfDays,
        unpaidDays,
        attendanceDeduction,
        allowances: 0,
        deductions: attendanceDeduction,
        netSalary: round2(basicSalary - attendanceDeduction),
        alreadyPaid: Boolean(existing),
        salaryId: existing?._id || null,
      };
    }),
  };
}
