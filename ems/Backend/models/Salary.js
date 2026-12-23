// models/Salary.js
import mongoose from "mongoose";

const SalarySchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true,
  },
  basicSalary: {
    type: Number,
    required: true,
  },
  allowances: {
    type: Number,
    default: 0,
  },
  deductions: {
    type: Number,
    default: 0,
  },
  netSalary: {
    type: Number, // <— capital “N” here
    required: true,
  },
  payDate: {
    type: Date,
    required: true,
  },
  // Pay period this record covers (set on every new record; older records may lack it)
  periodMonth: { type: Number, min: 1, max: 12 },
  periodYear: { type: Number },
  // Breakdown filled in by the payroll run
  attendanceDeduction: { type: Number, default: 0 },
  absentDays: { type: Number, default: 0 },
  workingDays: { type: Number },
  source: { type: String, enum: ["manual", "payroll"], default: "manual" },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// One payroll-run record per employee per month (manual entries, e.g. bonuses, are not limited)
SalarySchema.index(
  { employee: 1, periodYear: 1, periodMonth: 1 },
  { unique: true, partialFilterExpression: { source: "payroll" } }
);

export default mongoose.model("Salary", SalarySchema);
