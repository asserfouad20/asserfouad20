// backend/controllers/authController.js

import crypto from "crypto";
import User from "../models/User.js";
import Employee from "../models/Employee.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { sendMail, isMailConfigured } from "../utils/mailer.js";

const MIN_PASSWORD_LENGTH = 6;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/** Find a user by email, or by Employee ID. */
async function findUserByIdentifier(identifier) {
  const value = String(identifier).trim();
  let user = await User.findOne({ email: value });
  if (!user) {
    const employee = await Employee.findOne({ employeeId: value }).populate("userId");
    if (employee && employee.userId) user = employee.userId;
  }
  return user;
}

/**
 * @desc    Authenticate user & get token (with Email OR Employee ID)
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, error: "Email/Employee ID and password are required" });
  }

  try {
    const user = await findUserByIdentifier(email);

    // Same message for unknown user and wrong password, so the login form
    // cannot be used to discover which accounts exist.
    if (!user || !user.password || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({ success: false, error: "Invalid credentials" });
    }

    const payload = { userId: user._id, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_KEY, { expiresIn: "10d" });

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

/**
 * @desc    Verify user from token
 * @route   GET /api/auth/me
 * @access  Protected
 */
export const verifyUser = (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  return res.status(200).json({ success: true, user: req.user });
};

/**
 * @desc    Create a user account
 * @route   POST /api/auth/register
 * @access  Admin only (was public: anyone could create an admin)
 */
export const register = async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ success: false, error: "Name, email & password are required" });
  }
  if (String(password).length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    });
  }
  if (role && !["admin", "employee"].includes(role)) {
    return res.status(400).json({ success: false, error: "Invalid role" });
  }
  try {
    if (await User.exists({ email })) {
      return res.status(400).json({ success: false, error: "Email already exists" });
    }
    // The User model's pre-save hook hashes the password (hashing it here too
    // made the stored hash unusable).
    const user = await User.create({ name, email, password, role: role || "employee" });
    return res.status(201).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("register error:", err);
    return res.status(400).json({ success: false, error: err.message });
  }
};

/**
 * @desc    Change user password (for both admin and employee)
 * @route   PUT /api/auth/change-password
 * @access  Protected
 */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: "Current password and new password are required",
    });
  }
  if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    });
  }

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const isMatch = await bcrypt.compare(String(currentPassword), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: "Current password is incorrect",
      });
    }

    // Plain value: the pre-save hook hashes it exactly once.
    user.password = String(newPassword);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      error: "Server error while changing password",
    });
  }
};

/**
 * @desc    Email a password-reset link
 * @route   POST /api/auth/forgot-password
 * @access  Public (rate limited)
 */
export const forgotPassword = async (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ success: false, error: "Email or Employee ID is required" });
  }

  // Always the same answer, whether or not the account exists.
  const genericResponse = {
    success: true,
    message: "If an account exists for that email or Employee ID, a reset link has been sent.",
  };

  try {
    const user = await findUserByIdentifier(email);
    if (!user || !user.email) return res.status(200).json(genericResponse);

    const token = crypto.randomBytes(32).toString("hex");
    await User.updateOne(
      { _id: user._id },
      {
        resetPasswordToken: hashToken(token),
        resetPasswordExpires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      }
    );

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    const link = `${frontendUrl}/reset-password?token=${token}`;
    const text =
      `Hello ${user.name || ""},\n\n` +
      `We received a request to reset your Employee Management System password.\n` +
      `Open this link within 30 minutes to choose a new password:\n\n${link}\n\n` +
      `If you did not ask for this, you can ignore this email.`;

    await sendMail({ to: user.email, subject: "Reset your password", text });

    // Local development only, and only when explicitly enabled: hand the link
    // back so the flow can be tested without SMTP. NEVER enable in production —
    // it would let anyone reset any account.
    if (
      !isMailConfigured() &&
      process.env.DEV_RESET_LINKS === "true" &&
      process.env.NODE_ENV !== "production"
    ) {
      return res.status(200).json({ ...genericResponse, devResetLink: link });
    }
    return res.status(200).json(genericResponse);
  } catch (err) {
    console.error("forgotPassword error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

/**
 * @desc    Set a new password using a reset token
 * @route   POST /api/auth/reset-password
 * @access  Public (rate limited)
 */
export const resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !password) {
    return res.status(400).json({ success: false, error: "Token and new password are required" });
  }
  if (String(password).length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    });
  }

  try {
    const user = await User.findOne({
      resetPasswordToken: hashToken(String(token)),
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return res
        .status(400)
        .json({ success: false, error: "This reset link is invalid or has expired" });
    }

    user.password = String(password); // hashed by pre-save hook
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.status(200).json({ success: true, message: "Password has been reset. You can now log in." });
  } catch (err) {
    console.error("resetPassword error:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};
