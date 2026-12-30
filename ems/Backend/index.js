// Backend/index.js
import dotenv from "dotenv";
dotenv.config();

// Verify JWT_KEY is loaded
if (!process.env.JWT_KEY) {
  console.error("Missing JWT_KEY in environment variables");
  console.error("Make sure .env file exists in Backend folder with JWT_KEY defined");
  process.exit(1);
}

console.log("JWT_KEY loaded successfully");

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/auth.js";
import departmentRoutes from "./routes/department.js";
import employeeRoutes from "./routes/employee.js";
import connectToDatabase from "./db/db.js";
import salaryRouter from "./routes/salary.js";
import dashboardRouter from "./routes/dashboard.js";
import leaveRouter from "./routes/leave.js";
import attendanceRouter from "./routes/attendance.js";
import holidayRouter from "./routes/holiday.js";
import notificationRouter from "./routes/notification.js";
import { serveImage } from "./controllers/imageController.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Connect early; requests also wait for the connection (see below)
connectToDatabase().catch(() => {});

const app = express();

// Behind Vercel / a reverse proxy: needed so rate limiting sees the real client IP
app.set("trust proxy", 1);

// Middleware
// CORS_ORIGIN="https://app.example.com,http://localhost:3000" restricts browsers
// to those origins; unset keeps the previous behaviour (any origin).
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
// exposedHeaders: lets the frontend (another origin) read the payslip file name
app.use(
  cors({
    ...(allowedOrigins.length ? { origin: allowedOrigins } : {}),
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Wait for the database before handling a request. On a long-running server
// this resolves at once; on Vercel a new instance connects here first.
app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch {
    res.status(503).json({ success: false, error: "Database unavailable, please try again" });
  }
});

// Profile photos stored in the database
app.get("/uploads/:name", serveImage);

// Health check for uptime monitors: also confirms the database answers
app.get("/api/health", async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ success: true, status: "ok" });
  } catch {
    res.status(503).json({ success: false, status: "database unavailable" });
  }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/department", departmentRoutes);
app.use("/api/employee", employeeRoutes);
app.use("/api/salary", salaryRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/leave", leaveRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/holiday", holidayRouter);
app.use("/api/notification", notificationRouter);

// Unknown API route → JSON 404
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, error: "Not found" });
});

// Malformed JSON and other unhandled errors → JSON instead of an HTML page
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Invalid JSON body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, error: "Request body is too large" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, error: "Server error" });
});

// Start server. On Vercel the exported app runs as a function instead.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
