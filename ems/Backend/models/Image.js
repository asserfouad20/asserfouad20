// models/Image.js
// Profile photos are stored in the database instead of on disk, so they
// survive restarts on hosts without a persistent filesystem (like Vercel).
import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Image", imageSchema);
