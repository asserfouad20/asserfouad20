import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  addSalary,
  getSalary,
  previewPayroll,
  runPayroll,
  getPayrollHistory,
  downloadPayslip,
} from "../controllers/salaryController.js";

const router = express.Router();
const admin = [protect, authorize("admin")];

// Payslip PDF: the admin, or the employee the salary record belongs to
router.get("/payslip/:salaryId", protect, downloadPayslip);

// Monthly payroll run (admin)
router.get("/payroll/preview", ...admin, previewPayroll);
router.post("/payroll/run", ...admin, runPayroll);
router.get("/payroll/history", ...admin, getPayrollHistory);

router.post("/add", ...admin, addSalary);
router.get("/:id", ...admin, getSalary);

export default router;
