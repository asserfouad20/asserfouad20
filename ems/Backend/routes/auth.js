// Backend/routes/auth.js

import express from "express";
import {
  login,
  verifyUser,
  register,
  changePassword,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { loginLimiter, passwordResetLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/register", protect, authorize("admin"), register);
router.post("/login", loginLimiter, login);
router.get("/me", protect, verifyUser);
router.put("/change-password", protect, changePassword);
router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password", passwordResetLimiter, resetPassword);

export default router;
