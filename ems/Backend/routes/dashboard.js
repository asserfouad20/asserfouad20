// Backend/routes/dashboard.js
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getSummary, getAnalytics } from "../controllers/dashboardController.js";

const router = express.Router();

router.use(protect, authorize("admin"));

// Get dashboard summary statistics
router.get("/summary", getSummary);

// Chart data for the admin dashboard
router.get("/analytics", getAnalytics);

export default router;
