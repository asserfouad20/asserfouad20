// Backend/controllers/dashboardController.js
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import Leave from "../models/Leave.js";
import Attendance from "../models/Attendance.js";
import Salary from "../models/Salary.js";
import { toUTCDate } from "../utils/dates.js";

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The last `n` months (oldest first) as { year, month, label }. */
function lastMonths(n) {
  const now = new Date();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    out.push({ year, month, label: `${MONTH_SHORT[month - 1]} ${String(year).slice(2)}` });
  }
  return out;
}

/**
 * GET /api/dashboard/analytics
 * Chart data: headcount per department, today's attendance, leave requests and
 * payroll cost over the last 6 months.
 */
export const getAnalytics = async (req, res) => {
  try {
    const months = lastMonths(6);
    const since = new Date(Date.UTC(months[0].year, months[0].month - 1, 1));
    const today = toUTCDate(new Date());

    const [byDepartment, todayAttendance, totalEmployees, leaveAgg, payrollAgg] = await Promise.all([
      Employee.aggregate([
        { $group: { _id: "$department", count: { $sum: 1 } } },
        { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "dep" } },
        {
          $project: {
            _id: 0,
            department: { $ifNull: [{ $arrayElemAt: ["$dep.dep_name", 0] }, "Unassigned"] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      Attendance.aggregate([
        { $match: { date: today } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Employee.countDocuments(),
      Leave.aggregate([
        { $match: { appliedAt: { $gte: since } } },
        {
          $group: {
            _id: { year: { $year: "$appliedAt" }, month: { $month: "$appliedAt" }, status: "$status" },
            count: { $sum: 1 },
          },
        },
      ]),
      Salary.aggregate([
        {
          $project: {
            netSalary: 1,
            year: { $ifNull: ["$periodYear", { $year: "$payDate" }] },
            month: { $ifNull: ["$periodMonth", { $month: "$payDate" }] },
          },
        },
        {
          $match: {
            $expr: {
              $gte: [{ $add: [{ $multiply: ["$year", 12] }, "$month"] }, months[0].year * 12 + months[0].month],
            },
          },
        },
        { $group: { _id: { year: "$year", month: "$month" }, total: { $sum: "$netSalary" }, count: { $sum: 1 } } },
      ]),
    ]);

    const attendanceStatuses = ["Present", "Late", "Work from Home", "Half-Day", "On Leave", "Absent"];
    const marked = todayAttendance.reduce((s, a) => s + a.count, 0);
    const attendanceToday = attendanceStatuses
      .map((status) => ({ status, count: todayAttendance.find((a) => a._id === status)?.count || 0 }))
      .concat([{ status: "Not marked", count: Math.max(0, totalEmployees - marked) }]);

    const leaveTrend = months.map(({ year, month, label }) => {
      const row = { label, Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0 };
      leaveAgg
        .filter((l) => l._id.year === year && l._id.month === month)
        .forEach((l) => {
          row[l._id.status] = l.count;
        });
      return row;
    });

    const payrollTrend = months.map(({ year, month, label }) => {
      const p = payrollAgg.find((x) => x._id.year === year && x._id.month === month);
      return { label, total: Math.round((p?.total || 0) * 100) / 100, payments: p?.count || 0 };
    });

    return res.status(200).json({
      success: true,
      headcountByDepartment: byDepartment,
      attendanceToday,
      attendanceRateToday: totalEmployees
        ? Math.round(
            (attendanceToday
              .filter((a) => ["Present", "Late", "Work from Home", "Half-Day"].includes(a.status))
              .reduce((s, a) => s + a.count, 0) /
              totalEmployees) *
              100
          )
        : 0,
      leaveTrend,
      payrollTrend,
    });
  } catch (error) {
    console.error("getAnalytics error:", error);
    return res.status(500).json({ success: false, error: "Server error fetching analytics" });
  }
};

export const getSummary = async (req, res) => {
  try {
    // 1. Count total employees
    const totalEmployees = await Employee.countDocuments();

    // 2. Count total departments
    const totalDepartments = await Department.countDocuments();

    // 3. Calculate total monthly salary (sum of all employee salaries)
    const salaryAggregation = await Employee.aggregate([
      {
        $group: {
          _id: null,
          totalSalary: { $sum: "$salary" },
        },
      },
    ]);
    const monthlySalary = salaryAggregation.length > 0 ? salaryAggregation[0].totalSalary : 0;

    // 4. Count leaves by status
    const leaveStats = await Leave.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // Transform leave stats into an object for easier access
    const leaves = {
      applied: 0,
      approved: 0,
      pending: 0,
      rejected: 0,
    };

    leaveStats.forEach((stat) => {
      if (stat._id === "Approved") leaves.approved = stat.count;
      else if (stat._id === "Pending") leaves.pending = stat.count;
      else if (stat._id === "Rejected") leaves.rejected = stat.count;
    });

    // Total applied = all leaves regardless of status
    leaves.applied = await Leave.countDocuments();

    return res.status(200).json({
      success: true,
      totalEmployees,
      totalDepartments,
      monthlySalary,
      leaves,
    });
  } catch (error) {
    console.error("getSummary error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error fetching dashboard summary",
    });
  }
};
