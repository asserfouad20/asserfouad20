// Backend/models/Leave.js
import mongoose from "mongoose";
import { LEAVE_TYPES } from "./LeavePolicy.js";

const leaveSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true,
  },
  leaveType: {
    type: String,
    enum: LEAVE_TYPES,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  reason: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["Pending", "Approved", "Rejected", "Cancelled"],
    default: "Pending",
  },
  appliedAt: {
    type: Date,
    default: Date.now,
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  reviewedAt: {
    type: Date,
  },
  // Working days requested (weekends & holidays excluded), set when applying.
  // Older records may not have it; it is then computed on the fly.
  days: {
    type: Number,
  },
  // Optional note from the reviewer (e.g. reason for rejection)
  adminComment: {
    type: String,
    default: "",
  },
});

leaveSchema.index({ employee: 1, startDate: 1 });

export default mongoose.model("Leave", leaveSchema);
