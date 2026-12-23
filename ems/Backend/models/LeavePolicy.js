// Backend/models/LeavePolicy.js
// Yearly leave allowance (in working days) per leave type.
import mongoose from "mongoose";

export const LEAVE_TYPES = [
  "Sick Leave",
  "Casual Leave",
  "Annual Leave",
  "Maternity Leave",
  "Paternity Leave",
];

// Used until the admin saves their own policy
export const DEFAULT_ALLOWANCES = {
  "Sick Leave": 10,
  "Casual Leave": 7,
  "Annual Leave": 21,
  "Maternity Leave": 90,
  "Paternity Leave": 5,
};

const leavePolicySchema = new mongoose.Schema(
  {
    leaveType: { type: String, enum: LEAVE_TYPES, required: true, unique: true },
    daysPerYear: { type: Number, required: true, min: 0, max: 366 },
  },
  { timestamps: true }
);

const LeavePolicy = mongoose.model("LeavePolicy", leavePolicySchema);

/** Policy as { [leaveType]: daysPerYear }, with defaults for types not saved yet. */
export async function getPolicyMap() {
  const saved = await LeavePolicy.find();
  const map = { ...DEFAULT_ALLOWANCES };
  saved.forEach((p) => {
    map[p.leaveType] = p.daysPerYear;
  });
  return map;
}

export default LeavePolicy;
