import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getDepartments,
  addDepartment,
  getDepartment,
  updateDepartment,
  deleteDepartment,
} from "../controllers/departmentController.js";

const router = express.Router();

// All department management is admin-only
router.use(protect, authorize("admin"));

// GET  /api/department           → list all
router.get("/", getDepartments);

// POST /api/department/add       → create new
router.post("/add", addDepartment);

// GET  /api/department/:id       → fetch one
router.get("/:id", getDepartment);

// PUT  /api/department/:id       → update
router.put("/:id", updateDepartment);

// DELETE /api/department/:id     → delete
router.delete("/:id", deleteDepartment);

export default router;
