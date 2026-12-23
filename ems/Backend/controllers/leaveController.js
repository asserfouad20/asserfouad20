// Backend/controllers/leaveController.js
import Leave from "../models/Leave.js";
import Employee from "../models/Employee.js";
import LeavePolicy, { LEAVE_TYPES, getPolicyMap } from "../models/LeavePolicy.js";
import { toUTCDate, countWorkingDays, daySpan, yearRange } from "../utils/dates.js";
import { isValidId } from "../utils/validate.js";
import {
  ACTIVE_STATUSES,
  computeBalance,
  getHolidayKeys,
  leaveDays,
} from "../services/leaveService.js";
import { notifyAdmins, notifyUsers } from "../utils/notify.js";

const MAX_LEAVE_SPAN_DAYS = 366;

/** Add a `days` value to leaves created before it was stored. */
async function withDays(leaves) {
  const missing = leaves.filter((l) => typeof l.days !== "number");
  if (!missing.length) return leaves.map((l) => l.toObject());
  const minStart = new Date(Math.min(...missing.map((l) => new Date(l.startDate).getTime())));
  const maxEnd = new Date(Math.max(...missing.map((l) => new Date(l.endDate).getTime())));
  const holidayKeys = await getHolidayKeys(minStart, maxEnd);
  return leaves.map((l) => {
    const obj = l.toObject();
    if (typeof obj.days !== "number") obj.days = leaveDays(l, holidayKeys);
    return obj;
  });
}

const parseYear = (value) => {
  const y = Number(value || new Date().getUTCFullYear());
  return Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : null;
};

// Get all leaves for logged-in employee
export const getEmployeeLeaves = async (req, res) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id });

    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee record not found" });
    }

    const leaves = await Leave.find({ employee: employee._id }).sort({ appliedAt: -1 });

    return res.status(200).json({ success: true, leaves: await withDays(leaves) });
  } catch (error) {
    console.error("getEmployeeLeaves error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Apply for leave (employee creates leave request)
export const applyLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate } = req.body || {};
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";

    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        error: "All fields are required",
      });
    }
    if (!LEAVE_TYPES.includes(leaveType)) {
      return res.status(400).json({ success: false, error: "Invalid leave type" });
    }

    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee record not found" });
    }

    const start = toUTCDate(startDate);
    const end = toUTCDate(endDate);
    if (!start || !end) {
      return res.status(400).json({ success: false, error: "Invalid dates" });
    }
    if (end < start) {
      return res.status(400).json({
        success: false,
        error: "End date must be after start date",
      });
    }
    if (daySpan(start, end) > MAX_LEAVE_SPAN_DAYS) {
      return res.status(400).json({ success: false, error: "A leave request cannot be longer than one year" });
    }

    // No overlap with another pending or approved request
    const overlapping = await Leave.findOne({
      employee: employee._id,
      status: { $in: ACTIVE_STATUSES },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });
    if (overlapping) {
      return res.status(400).json({
        success: false,
        error: `These dates overlap your ${overlapping.status.toLowerCase()} ${overlapping.leaveType} (${overlapping.startDate
          .toISOString()
          .slice(0, 10)} to ${overlapping.endDate.toISOString().slice(0, 10)})`,
      });
    }

    // Working days requested (weekends and holidays don't count)
    const holidayKeys = await getHolidayKeys(start, end);
    const days = countWorkingDays(start, end, holidayKeys);
    if (days === 0) {
      return res.status(400).json({
        success: false,
        error: "The selected dates are all weekends or holidays; no leave is needed",
      });
    }

    // Balance check for every calendar year the leave touches
    for (let y = start.getUTCFullYear(); y <= end.getUTCFullYear(); y++) {
      const { start: ys, end: ye } = yearRange(y);
      const daysInYear = countWorkingDays(start, end, holidayKeys, ys, ye);
      if (!daysInYear) continue;
      const { balances } = await computeBalance(employee._id, y);
      const balance = balances.find((b) => b.leaveType === leaveType);
      if (daysInYear > balance.remaining) {
        return res.status(400).json({
          success: false,
          error: `Not enough ${leaveType} balance for ${y}: you requested ${daysInYear} working day(s) but have ${balance.remaining} left`,
        });
      }
    }

    const leave = await Leave.create({
      employee: employee._id,
      leaveType,
      startDate: start,
      endDate: end,
      reason,
      days,
      status: "Pending",
    });

    await notifyAdmins({
      title: "New leave request",
      message: `${req.user.name || "An employee"} requested ${days} day(s) of ${leaveType}.`,
      type: "leave",
      link: "/admin-dashboard/leave",
    });

    return res.status(201).json({
      success: true,
      message: "Leave application submitted successfully",
      leave,
    });
  } catch (error) {
    console.error("applyLeave error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error applying for leave",
    });
  }
};

// Employee: cancel one of their own pending requests
export const cancelLeave = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, error: "Invalid leave ID" });
  }
  try {
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee record not found" });
    }
    const leave = await Leave.findOneAndUpdate(
      { _id: id, employee: employee._id, status: "Pending" },
      { status: "Cancelled" },
      { new: true }
    );
    if (!leave) {
      return res
        .status(400)
        .json({ success: false, error: "Only your own pending requests can be cancelled" });
    }
    return res.status(200).json({ success: true, message: "Leave request cancelled", leave });
  } catch (error) {
    console.error("cancelLeave error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Admin: Get all leaves
export const getAllLeaves = async (req, res) => {
  try {
    const leaves = await Leave.find()
      .populate({
        path: "employee",
        populate: {
          path: "userId",
          select: "name email",
        },
      })
      .sort({ appliedAt: -1 });

    return res.status(200).json({ success: true, leaves: await withDays(leaves) });
  } catch (error) {
    console.error("getAllLeaves error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Admin: Update leave status
export const updateLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const adminComment =
      typeof req.body?.adminComment === "string" ? req.body.adminComment.trim().slice(0, 500) : "";

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, error: "Invalid leave ID" });
    }
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        error: "Invalid status. Must be 'Approved' or 'Rejected'",
      });
    }

    // Only pending requests can be reviewed (stops approving a cancelled one)
    const leave = await Leave.findOneAndUpdate(
      { _id: id, status: "Pending" },
      {
        status,
        adminComment,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true }
    ).populate("employee", "userId");

    if (!leave) {
      const exists = await Leave.exists({ _id: id });
      return exists
        ? res.status(400).json({ success: false, error: "This request has already been reviewed or cancelled" })
        : res.status(404).json({ success: false, error: "Leave not found" });
    }

    if (leave.employee?.userId) {
      const range = `${leave.startDate.toISOString().slice(0, 10)} to ${leave.endDate
        .toISOString()
        .slice(0, 10)}`;
      await notifyUsers(
        [leave.employee.userId],
        {
          title: `Leave ${status.toLowerCase()}`,
          message:
            `Your ${leave.leaveType} (${range}) was ${status.toLowerCase()}.` +
            (adminComment ? ` Note: ${adminComment}` : ""),
          type: "leave",
          link: "/employee-dashboard/leaves",
        },
        { email: true }
      );
    }

    return res.status(200).json({
      success: true,
      message: `Leave ${status.toLowerCase()} successfully`,
      leave,
    });
  } catch (error) {
    console.error("updateLeaveStatus error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Employee: own balance (?year=2026)
export const getMyBalance = async (req, res) => {
  try {
    const year = parseYear(req.query.year);
    if (!year) return res.status(400).json({ success: false, error: "Invalid year" });
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee record not found" });
    }
    const result = await computeBalance(employee._id, year);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error("getMyBalance error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Admin: balance of one employee
export const getEmployeeBalance = async (req, res) => {
  try {
    const { employeeId } = req.params;
    if (!isValidId(employeeId)) {
      return res.status(400).json({ success: false, error: "Invalid employee ID" });
    }
    const year = parseYear(req.query.year);
    if (!year) return res.status(400).json({ success: false, error: "Invalid year" });
    if (!(await Employee.exists({ _id: employeeId }))) {
      return res.status(404).json({ success: false, error: "Employee not found" });
    }
    const result = await computeBalance(employeeId, year);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error("getEmployeeBalance error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Yearly allowance per leave type
export const getPolicy = async (req, res) => {
  try {
    const map = await getPolicyMap();
    return res.status(200).json({
      success: true,
      policy: LEAVE_TYPES.map((leaveType) => ({ leaveType, daysPerYear: map[leaveType] })),
    });
  } catch (error) {
    console.error("getPolicy error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// Admin: body { policy: [{ leaveType, daysPerYear }] }
export const updatePolicy = async (req, res) => {
  try {
    const list = Array.isArray(req.body?.policy) ? req.body.policy : null;
    if (!list || !list.length) {
      return res.status(400).json({ success: false, error: "policy must be a non-empty list" });
    }
    for (const item of list) {
      const days = Number(item?.daysPerYear);
      if (!LEAVE_TYPES.includes(item?.leaveType)) {
        return res.status(400).json({ success: false, error: `Invalid leave type: ${item?.leaveType}` });
      }
      if (!Number.isInteger(days) || days < 0 || days > 366) {
        return res.status(400).json({
          success: false,
          error: `Days for ${item.leaveType} must be a whole number between 0 and 366`,
        });
      }
    }
    await LeavePolicy.bulkWrite(
      list.map((item) => ({
        updateOne: {
          filter: { leaveType: item.leaveType },
          update: { $set: { daysPerYear: Number(item.daysPerYear) } },
          upsert: true,
        },
      }))
    );
    return getPolicy(req, res);
  } catch (error) {
    console.error("updatePolicy error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

