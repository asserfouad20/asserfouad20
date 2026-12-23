import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  uploadProfileImage,
  addEmployee,
  getEmployees,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  fetchEmployeesByDepId,
  getEmployeeDetail,
  getEmployeeSalary,
  changePassword,
} from "../controllers/employeeController.js";

const router = express.Router();
const admin = [protect, authorize("admin")];

// Employee self-service routes (must come before :id routes)
router.get("/detail", protect, getEmployeeDetail);
router.get("/salary", protect, getEmployeeSalary);
router.put("/change-password", protect, changePassword);

// Admin routes
router.post("/add", ...admin, uploadProfileImage, addEmployee);
router.get("/", ...admin, getEmployees);
router.get("/department/:id", ...admin, fetchEmployeesByDepId);
router.get("/:id", ...admin, getEmployee);
router.put("/:id", ...admin, uploadProfileImage, updateEmployee);
router.delete("/:id", ...admin, deleteEmployee);

export default router;
