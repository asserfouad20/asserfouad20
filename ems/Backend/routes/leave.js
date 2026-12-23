// Backend/routes/leave.js
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getEmployeeLeaves,
  applyLeave,
  cancelLeave,
  getAllLeaves,
  updateLeaveStatus,
  getMyBalance,
  getEmployeeBalance,
  getPolicy,
  updatePolicy,
} from "../controllers/leaveController.js";

const router = express.Router();
const admin = [protect, authorize("admin")];

// Employee routes
router.get("/employee", protect, getEmployeeLeaves);
router.post("/apply", protect, applyLeave);
router.get("/balance", protect, getMyBalance);
router.put("/:id/cancel", protect, cancelLeave);

// Leave policy (yearly allowances): anyone signed in can read, admin edits
router.get("/policy", protect, getPolicy);
router.put("/policy", ...admin, updatePolicy);

// Admin routes
router.get("/balance/:employeeId", ...admin, getEmployeeBalance);
router.get("/", ...admin, getAllLeaves);
router.put("/:id", ...admin, updateLeaveStatus);

export default router;
