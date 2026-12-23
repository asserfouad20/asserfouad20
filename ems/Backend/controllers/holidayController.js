// Backend/controllers/holidayController.js
import Holiday from "../models/Holiday.js";
import User from "../models/User.js";
import { toUTCDate, yearRange, getWeekendDays } from "../utils/dates.js";
import { isValidId } from "../utils/validate.js";
import { notifyUsers } from "../utils/notify.js";

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// GET /api/holiday?year=2026  (all signed-in users)
export const getHolidays = async (req, res) => {
  try {
    const query = {};
    if (req.query.year) {
      const y = Number(req.query.year);
      if (!Number.isInteger(y) || y < 2000 || y > 2100) {
        return res.status(400).json({ success: false, error: "Invalid year" });
      }
      const { start, end } = yearRange(y);
      query.date = { $gte: start, $lt: end };
    }
    const holidays = await Holiday.find(query).sort({ date: 1 });
    return res.status(200).json({ success: true, holidays, weekendDays: getWeekendDays() });
  } catch (error) {
    console.error("getHolidays error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// POST /api/holiday  { name, date, description }
export const addHoliday = async (req, res) => {
  try {
    const name = clean(req.body?.name, 100);
    const description = clean(req.body?.description, 300);
    const date = toUTCDate(req.body?.date);
    if (!name || !date) {
      return res.status(400).json({ success: false, error: "Holiday name and a valid date are required" });
    }
    const holiday = await Holiday.create({ name, date, description });

    // Let employees know about upcoming holidays
    if (date >= toUTCDate(new Date())) {
      const employees = await User.find({ role: "employee" }).select("_id");
      await notifyUsers(
        employees.map((u) => u._id),
        {
          title: "New public holiday",
          message: `${name} on ${date.toISOString().slice(0, 10)}`,
          type: "holiday",
          link: "/employee-dashboard/attendance",
        }
      );
    }

    return res.status(201).json({ success: true, holiday });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: "A holiday already exists on that date" });
    }
    console.error("addHoliday error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// PUT /api/holiday/:id
export const updateHoliday = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, error: "Invalid holiday ID" });
  }
  try {
    const update = {};
    if (req.body?.name !== undefined) {
      update.name = clean(req.body.name, 100);
      if (!update.name) return res.status(400).json({ success: false, error: "Holiday name is required" });
    }
    if (req.body?.date !== undefined) {
      update.date = toUTCDate(req.body.date);
      if (!update.date) return res.status(400).json({ success: false, error: "Invalid date" });
    }
    if (req.body?.description !== undefined) update.description = clean(req.body.description, 300);

    const holiday = await Holiday.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!holiday) return res.status(404).json({ success: false, error: "Holiday not found" });
    return res.status(200).json({ success: true, holiday });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: "A holiday already exists on that date" });
    }
    console.error("updateHoliday error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// DELETE /api/holiday/:id
export const deleteHoliday = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, error: "Invalid holiday ID" });
  }
  try {
    const holiday = await Holiday.findByIdAndDelete(id);
    if (!holiday) return res.status(404).json({ success: false, error: "Holiday not found" });
    return res.status(200).json({ success: true, message: "Holiday deleted" });
  } catch (error) {
    console.error("deleteHoliday error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};
