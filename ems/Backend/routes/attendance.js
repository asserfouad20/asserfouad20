// Backend/routes/attendance.js

import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  markAttendance,
  getAttendance,
  getMyAttendance,
  updateAttendance,
  deleteAttendance,
  getAttendanceReport,
} from "../controllers/attendanceController.js";

const router = express.Router();
const admin = [protect, authorize("admin")];

// Employee route (before :id routes)
router.get("/my-attendance", protect, getMyAttendance);

// Admin routes
router.post("/mark", ...admin, markAttendance);
router.get("/", ...admin, getAttendance);
router.get("/report", ...admin, getAttendanceReport);
router.put("/:id", ...admin, updateAttendance);
router.delete("/:id", ...admin, deleteAttendance);

export default router;
