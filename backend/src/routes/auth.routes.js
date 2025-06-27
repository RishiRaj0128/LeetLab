import express from "express";
import csrf from "csurf";

import {
  register,
  login,
  logout,
  getProfile,
  verifyUser,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  changeCurrentPassword,
  getPublicProfile,
} from "../controllers/auth.controller.js";

import { protect } from "../middlewares/auth.middleware.js";

// ⚠️ Use CSRF only in production (already set in `index.js` for global use)
// This local use is safe but redundant unless you're testing CSRF manually here.
const csrfProtection = process.env.NODE_ENV === "production" ? csrf({ cookie: true }) : (_req, _res, next) => next();

const authRoutes = express.Router();

// 📌 PUBLIC ROUTES
authRoutes.post("/register", csrfProtection, register);
authRoutes.post("/login", csrfProtection, login);
authRoutes.post("/logout", csrfProtection, logout);

authRoutes.get("/verify/:token", verifyUser); // ✅ Email verification
authRoutes.post("/resend-verification", csrfProtection, resendVerificationEmail);
authRoutes.post("/forgot-password", csrfProtection, forgotPassword);
authRoutes.post("/reset-password/:token", csrfProtection, resetPassword);

// 🔐 PROTECTED ROUTES
authRoutes.get("/profile", protect, getProfile);
authRoutes.post("/change-password", protect, csrfProtection, changeCurrentPassword);

// 🌍 PUBLIC USER PROFILE
authRoutes.get("/public/:id", getPublicProfile);

// ✅ Optional: Expose CSRF token (for frontend form protection)
authRoutes.get("/csrf-token", csrfProtection, (req, res) => {
  res.status(200).json({ csrfToken: req.csrfToken() });
});

export default authRoutes;
