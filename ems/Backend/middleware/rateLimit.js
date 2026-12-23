// Backend/middleware/rateLimit.js
import rateLimit from "express-rate-limit";

const json = (message) => ({ success: false, error: message });

// Login: 10 failed attempts per 15 minutes per IP (successful logins don't count)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: json("Too many login attempts. Please try again in 15 minutes."),
});

// Forgot / reset password: 5 requests per 15 minutes per IP
export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RESET_RATE_LIMIT) || 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: json("Too many requests. Please try again in 15 minutes."),
});
