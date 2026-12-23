// Backend/models/Holiday.js
import mongoose from "mongoose";

const holidaySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Stored as UTC midnight (see utils/dates.js)
    date: { type: Date, required: true, unique: true },
    description: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("Holiday", holidaySchema);
