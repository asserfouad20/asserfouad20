// controllers/salaryController.js
import PDFDocument from "pdfkit";
import Salary from "../models/Salary.js";
import Employee from "../models/Employee.js";
import { isValidId, parseAmount } from "../utils/validate.js";
import { toUTCDate, isValidPeriod } from "../utils/dates.js";
import { computePayroll, MONTH_NAMES } from "../services/payrollService.js";
import { notifyUsers } from "../utils/notify.js";

const round2 = (n) => Math.round(n * 100) / 100;
const money = (n) =>
  `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// POST /api/salary/add  (admin, one salary record)
export const addSalary = async (req, res) => {
  try {
    const { employee, payDate } = req.body || {};
    const basicSalary = parseAmount(req.body?.basicSalary, NaN);
    const allowances = parseAmount(req.body?.allowances, 0);
    const deductions = parseAmount(req.body?.deductions, 0);
    const pay = toUTCDate(payDate);

    if (!isValidId(employee)) {
      return res.status(400).json({ success: false, error: "Please select a valid employee" });
    }
    if ([basicSalary, allowances, deductions].some(Number.isNaN)) {
      return res.status(400).json({
        success: false,
        error: "Basic salary, allowances and deductions must be numbers of 0 or more",
      });
    }
    if (!pay) {
      return res.status(400).json({ success: false, error: "A valid pay date is required" });
    }
    const netSalary = round2(basicSalary + allowances - deductions);
    if (netSalary < 0) {
      return res.status(400).json({ success: false, error: "Deductions cannot be more than the total salary" });
    }

    const emp = await Employee.findById(employee);
    if (!emp) {
      return res.status(404).json({ success: false, error: "Employee not found" });
    }

    const salary = await Salary.create({
      employee,
      basicSalary,
      allowances,
      deductions,
      netSalary,
      payDate: pay,
      periodMonth: pay.getUTCMonth() + 1,
      periodYear: pay.getUTCFullYear(),
      source: "manual",
    });

    await notifyUsers([emp.userId], {
      title: "Salary paid",
      message: `A salary payment of ${money(netSalary)} was added for ${pay.toISOString().slice(0, 10)}.`,
      type: "salary",
      link: "/employee-dashboard/salary",
    });

    res.status(200).json({ success: true, salary });
  } catch (err) {
    console.error("addSalary error:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// GET /api/salary/:id  (admin, salary history of one employee)
export const getSalary = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, error: "Invalid employee ID" });
    }
    const salary = await Salary.find({ employee: id })
      .sort({ payDate: -1 })
      .populate({
        path: "employee",
        select: "employeeId userId",
        populate: {
          path: "userId",
          select: "name",
        },
      });

    return res.status(200).json({ success: true, salary });
  } catch (err) {
    console.error("getSalary error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

const readPeriod = (src) => {
  const month = Number(src?.month);
  const year = Number(src?.year);
  return isValidPeriod(month, year) ? { month, year } : null;
};

// GET /api/salary/payroll/preview?month=12&year=2026
export const previewPayroll = async (req, res) => {
  try {
    const period = readPeriod(req.query);
    if (!period) return res.status(400).json({ success: false, error: "Invalid month or year" });
    const payroll = await computePayroll(period.month, period.year);
    return res.status(200).json({ success: true, ...payroll });
  } catch (err) {
    console.error("previewPayroll error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// POST /api/salary/payroll/run
// { month, year, payDate, items?: [{ employee, allowances, deductions }] }
// `items` limits the run to those employees and adds allowances / extra deductions
// on top of the computed attendance deduction. Without it, everyone not yet paid is paid.
export const runPayroll = async (req, res) => {
  try {
    const period = readPeriod(req.body);
    if (!period) return res.status(400).json({ success: false, error: "Invalid month or year" });
    const payDate = toUTCDate(req.body?.payDate);
    if (!payDate) return res.status(400).json({ success: false, error: "A valid pay date is required" });

    const items = Array.isArray(req.body?.items) ? req.body.items : null;
    const itemMap = new Map();
    if (items) {
      for (const item of items) {
        if (!isValidId(String(item?.employee))) {
          return res.status(400).json({ success: false, error: "Invalid employee in payroll items" });
        }
        itemMap.set(String(item.employee), item);
      }
    }

    const { rows, workingDays } = await computePayroll(period.month, period.year);
    const toPay = rows.filter((r) => !r.alreadyPaid && (!items || itemMap.has(String(r.employee))));

    // Validate every row before writing anything
    const docs = [];
    for (const row of toPay) {
      const item = itemMap.get(String(row.employee)) || {};
      const allowances = parseAmount(item.allowances, 0);
      const extra = parseAmount(item.deductions, 0);
      if (Number.isNaN(allowances) || Number.isNaN(extra)) {
        return res.status(400).json({
          success: false,
          error: `Allowances and deductions for ${row.name} must be numbers of 0 or more`,
        });
      }
      const deductions = round2(row.attendanceDeduction + extra);
      const netSalary = round2(row.basicSalary + allowances - deductions);
      if (netSalary < 0) {
        return res.status(400).json({
          success: false,
          error: `Deductions for ${row.name} are more than their total salary`,
        });
      }
      docs.push({
        employee: row.employee,
        basicSalary: row.basicSalary,
        allowances,
        deductions,
        netSalary,
        payDate,
        periodMonth: period.month,
        periodYear: period.year,
        attendanceDeduction: row.attendanceDeduction,
        absentDays: row.unpaidDays,
        workingDays,
        source: "payroll",
      });
    }

    if (!docs.length) {
      return res.status(400).json({
        success: false,
        error: "Nothing to pay: everyone selected has already been paid for this month",
      });
    }

    // Re-check right before writing, in case another run happened meanwhile
    const already = await Salary.find({
      employee: { $in: docs.map((d) => d.employee) },
      periodMonth: period.month,
      periodYear: period.year,
    }).select("employee");
    const alreadySet = new Set(already.map((s) => String(s.employee)));
    const finalDocs = docs.filter((d) => !alreadySet.has(String(d.employee)));
    if (!finalDocs.length) {
      return res.status(409).json({ success: false, error: "This payroll has already been run" });
    }

    const created = await Salary.insertMany(finalDocs);

    // Notify each paid employee
    const emps = await Employee.find({ _id: { $in: created.map((s) => s.employee) } }).select("userId");
    const label = `${MONTH_NAMES[period.month - 1]} ${period.year}`;
    await notifyUsers(emps.map((e) => e.userId), {
      title: "Payslip ready",
      message: `Your payslip for ${label} is ready to download.`,
      type: "salary",
      link: "/employee-dashboard/salary",
    });

    const total = round2(created.reduce((s, c) => s + c.netSalary, 0));
    return res.status(201).json({
      success: true,
      message: `Payroll for ${label} completed: ${created.length} employee(s) paid, total ${money(total)}`,
      count: created.length,
      total,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, error: "This payroll has already been run" });
    }
    console.error("runPayroll error:", err);
    return res.status(500).json({ success: false, error: "Server error running payroll" });
  }
};

// GET /api/salary/payroll/history  → totals per pay period
export const getPayrollHistory = async (req, res) => {
  try {
    const history = await Salary.aggregate([
      {
        $group: {
          _id: {
            year: { $ifNull: ["$periodYear", { $year: "$payDate" }] },
            month: { $ifNull: ["$periodMonth", { $month: "$payDate" }] },
          },
          count: { $sum: 1 },
          totalNet: { $sum: "$netSalary" },
          totalDeductions: { $sum: "$deductions" },
          totalAllowances: { $sum: "$allowances" },
        },
      },
      { $sort: { "_id.year": -1, "_id.month": -1 } },
    ]);
    return res.status(200).json({
      success: true,
      history: history.map((h) => ({
        year: h._id.year,
        month: h._id.month,
        count: h.count,
        totalNet: round2(h.totalNet),
        totalDeductions: round2(h.totalDeductions),
        totalAllowances: round2(h.totalAllowances),
      })),
    });
  } catch (err) {
    console.error("getPayrollHistory error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// GET /api/salary/payslip/:salaryId  → PDF (admin, or the employee it belongs to)
export const downloadPayslip = async (req, res) => {
  try {
    const { salaryId } = req.params;
    if (!isValidId(salaryId)) {
      return res.status(400).json({ success: false, error: "Invalid salary ID" });
    }
    const salary = await Salary.findById(salaryId).populate({
      path: "employee",
      populate: [
        { path: "userId", select: "name email" },
        { path: "department", select: "dep_name" },
      ],
    });
    if (!salary) return res.status(404).json({ success: false, error: "Salary record not found" });

    const isOwner = salary.employee?.userId && String(salary.employee.userId._id) === String(req.user._id);
    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({ success: false, error: "You can only download your own payslips" });
    }

    const emp = salary.employee;
    const payDate = new Date(salary.payDate);
    const month = salary.periodMonth || payDate.getUTCMonth() + 1;
    const year = salary.periodYear || payDate.getUTCFullYear();
    const period = `${MONTH_NAMES[month - 1]} ${year}`;
    const fileName = `payslip-${(emp?.employeeId || "employee").replace(/[^\w-]/g, "")}-${year}-${String(month).padStart(2, "0")}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(res);

    const company = process.env.COMPANY_NAME || "Employee Management System";
    doc.rect(0, 0, doc.page.width, 90).fill("#1e40af");
    doc.fill("#ffffff").fontSize(20).font("Helvetica-Bold").text(company, 50, 30);
    doc.fontSize(12).font("Helvetica").text(`Payslip — ${period}`, 50, 58);

    doc.fill("#111827").moveDown(3);
    const startY = 120;
    const info = [
      ["Employee name", emp?.userId?.name || "N/A"],
      ["Employee ID", emp?.employeeId || "N/A"],
      ["Department", emp?.department?.dep_name || "N/A"],
      ["Designation", emp?.designation || "N/A"],
      ["Pay date", payDate.toISOString().slice(0, 10)],
      ["Pay period", period],
    ];
    info.forEach(([label, value], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 50 + col * 260;
      const y = startY + row * 36;
      doc.font("Helvetica").fontSize(9).fill("#6b7280").text(label.toUpperCase(), x, y);
      doc.font("Helvetica-Bold").fontSize(11).fill("#111827").text(String(value), x, y + 12, { width: 240 });
    });

    // Earnings / deductions table
    let y = startY + 3 * 36 + 20;
    const line = (label, amount, opts = {}) => {
      doc.font(opts.bold ? "Helvetica-Bold" : "Helvetica").fontSize(11).fill(opts.color || "#111827");
      doc.text(label, 60, y);
      doc.text(amount, 350, y, { width: 185, align: "right" });
      y += 24;
    };
    const rule = () => {
      doc.moveTo(50, y - 6).lineTo(545, y - 6).strokeColor("#d1d5db").lineWidth(1).stroke();
    };

    doc.rect(50, y - 8, 495, 26).fill("#f3f4f6");
    doc.fill("#111827");
    line("Description", "Amount", { bold: true });
    line("Basic salary", money(salary.basicSalary));
    line("Allowances", money(salary.allowances), { color: "#047857" });
    rule();
    if (salary.attendanceDeduction > 0) {
      line(
        `Unpaid absence (${salary.absentDays} day(s) of ${salary.workingDays} working days)`,
        `- ${money(salary.attendanceDeduction)}`,
        { color: "#b91c1c" }
      );
      const other = round2(salary.deductions - salary.attendanceDeduction);
      if (other > 0) line("Other deductions", `- ${money(other)}`, { color: "#b91c1c" });
    } else {
      line("Deductions", `- ${money(salary.deductions)}`, { color: "#b91c1c" });
    }
    rule();
    y += 4;
    doc.rect(50, y - 8, 495, 30).fill("#dbeafe");
    line("NET SALARY", money(salary.netSalary), { bold: true, color: "#1e3a8a" });

    doc
      .font("Helvetica")
      .fontSize(8)
      .fill("#9ca3af")
      .text(
        `Generated on ${new Date().toISOString().slice(0, 10)}. This is a computer-generated payslip and needs no signature.`,
        50,
        760,
        { width: 495, align: "center" }
      );

    doc.end();
  } catch (err) {
    console.error("downloadPayslip error:", err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, error: "Could not generate payslip" });
    }
    res.end();
  }
};
