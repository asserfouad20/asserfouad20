// Backend/routes/holiday.js
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getHolidays,
  addHoliday,
  updateHoliday,
  deleteHoliday,
} from "../controllers/holidayController.js";

const router = express.Router();
const admin = [protect, authorize("admin")];

router.get("/", protect, getHolidays);
router.post("/", ...admin, addHoliday);
router.put("/:id", ...admin, updateHoliday);
router.delete("/:id", ...admin, deleteHoliday);

export default router;
