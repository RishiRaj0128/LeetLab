import bcrypt from "bcryptjs";
import { db } from "../libs/db.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import dotenv from "dotenv";
import { userRole } from "../generated/prisma/index.js";
import { sendMail, emailVerificationMailGenContent, forgotPasswordMailGenContent } from "../utils/mail.js";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import logger from "../utils/logger.js";

dotenv.config();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  username: z.string().min(3),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(8),
  newPassword: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
});

const hashToken = (token) => {
  return crypto
    .createHmac("sha256", process.env.TOKEN_SECRET)
    .update(token)
    .digest("hex");
};

const jwtOptions = {
  expiresIn: "15m",
  audience: "leetcode-clone",
  issuer: "leetcoder",
};

const generateJWT = (payload) => jwt.sign(payload, process.env.JWT_SECRET, jwtOptions);

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many login attempts. Try again later."
});

export const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many registration attempts. Try again later."
});

export const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many verification email requests. Try again later."
});

export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many password reset requests. Try again later.",
});

const track = (stage, info = {}) => logger.info(`[TRACK] ${stage}`, info);

export const register = async (req, res) => {
  track("[REGISTER] Request received", req.body);

  try {
    // ✅ Validate input
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      track("[REGISTER] Validation failed", parsed.error.flatten());
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const { name, email, username, password } = parsed.data;

    // ✅ Check if email or username already exists
    const existingUser = await db.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      track("[REGISTER] Email or username already exists", { email, username });
      return res.status(400).json({
        message: "User with this email or username already exists",
      });
    }

    // ✅ Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    // ✅ Create email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const hashedVerificationToken = hashToken(verificationToken);
    const expiryDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

    // ✅ Create user
    const user = await db.user.create({
      data: {
        name,
        email,
        username,
        password: hashedPassword,
        role: userRole.USER,
        emailVerificationToken: hashedVerificationToken,
        emailVerificationExpiry: expiryDate,
      },
    });

    // ✅ Send verification email
    const verificationUrl = `${process.env.FRONTEND_URL}/verify/${verificationToken}`;
    await sendMail({
      email: user.email,
      subject: "Verify Your Email",
      mailGenContent: emailVerificationMailGenContent(user.username, verificationUrl),
    });

    track("[REGISTER] Verification email sent", { userId: user.id });

    res.status(201).json({
      success: true,
      message: "Registration successful. Please check your email to verify your account.",
    });
  } catch (error) {
    logger.error("[REGISTER] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const login = async (req, res) => {
  track("[LOGIN] Request received", req.body);

  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      track("[LOGIN] Validation failed", parsed.error);
      return res.status(400).json({
        message: "Validation failed",
        errors: parsed.error.errors,
      });
    }

    const { email, password } = parsed.data;
    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      track("[LOGIN] User not found", { email });
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      track("[LOGIN] Password mismatch", { userId: user.id });
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (!user.isEmailVerified) {
      track("[LOGIN] Email not verified", { userId: user.id });
      return res.status(403).json({ message: "Please verify your email before logging in" });
    }

    const accessToken = generateJWT({ id: user.id });

    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      sameSite: "Strict",
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    track("[LOGIN] Successful login", { userId: user.id });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: accessToken,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error("[LOGIN] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const verifyUser = async (req, res) => {
  const { token } = req.params;
  track("[VERIFY] Verifying email", { token });

  try {
    const hashedToken = hashToken(token);

    const user = await db.user.findFirst({
      where: {
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      track("[VERIFY] Invalid or expired token", { hashedToken });
      return res.redirect(`${process.env.FRONTEND_URL}/email-verification-failed`);
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      },
    });

    track("[VERIFY] Email verified successfully", { userId: user.id });
    res.redirect(`${process.env.FRONTEND_URL}/login`);
  } catch (error) {
    logger.error("[VERIFY] Internal error", error);
    res.redirect(`${process.env.FRONTEND_URL}/error`);
  }
};


// ✅ Resend Verification Email
export const resendVerificationEmail = async (req, res) => {
  const { email } = req.body;
  track("[RESEND] Request received", { email });

  try {
    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      track("[RESEND] User not found", { email });
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      track("[RESEND] Already verified", { userId: user.id });
      return res.status(400).json({ message: "Email is already verified" });
    }

    const newToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = hashToken(newToken);

    await db.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    const verificationUrl = `${process.env.FRONTEND_URL}/verify/${newToken}`;

    await sendMail({
      email: user.email,
      subject: "Resend Verification Email",
      mailGenContent: emailVerificationMailGenContent(user.username, verificationUrl),
    });

    track("[RESEND] Verification email sent", { userId: user.id });

    res.status(200).json({
      success: true,
      message: "Verification email resent successfully",
    });
  } catch (error) {
    logger.error("[RESEND] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


// ✅ Change Current Password


export const changeCurrentPassword = async (req, res) => {
  const parseResult = changePasswordSchema.safeParse(req.body);
  if (!parseResult.success) {
    track("[CHANGE PASSWORD] Validation failed", parseResult.error.flatten());
    return res.status(400).json({ message: "Invalid input", errors: parseResult.error.flatten() });
  }
  const { oldPassword, newPassword } = parseResult.data;
  track("[CHANGE PASSWORD] Request received", { userId: req.user?.id });
  try {
    const user = await db.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Old password is incorrect" });

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await db.user.update({ where: { id: user.id }, data: { password: hashedPassword } });

    track("[CHANGE PASSWORD] Password updated", { userId: user.id });
    res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    logger.error("[CHANGE PASSWORD] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


// ✅ Refresh Token Strategy
export const refreshToken = async (req, res) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) return res.status(401).json({ message: "No refresh token provided" });

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const user = await db.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(403).json({ message: "User not found" });

    // Rotate refresh token
    const newAccessToken = generateJWT({ id: user.id });
    const newRefreshToken = jwt.sign({ id: user.id }, process.env.REFRESH_TOKEN_SECRET, {
      expiresIn: "7d",
    });

    // Optional: store refresh tokens in DB or in-memory store
    res.cookie("token", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    track("[REFRESH] Tokens refreshed", { userId: user.id });
    res.status(200).json({ token: newAccessToken });
  } catch (error) {
    logger.error("[REFRESH] Refresh token error", error);
    res.status(401).json({ message: "Invalid or expired refresh token" });
  }
};


// ✅ Forgot Password
const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email format")
});

export const forgotPassword = async (req, res) => {
  track("[FORGOT PASSWORD] Request received", req.body);
  try {
    const parseResult = forgotPasswordSchema.safeParse(req.body);
  if (!parseResult.success) {
    track("[FORGOT PASSWORD] Validation failed", parseResult.error.flatten());
    return res.status(400).json({ message: "Invalid input", errors: parseResult.error.flatten() });
  }
  const { email } = parseResult.data;
    const user = await db.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ message: "User not found" });

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedResetToken = hashToken(resetToken);
    await db.user.update({
      where: { id: user.id },
      data: {
        forgotPasswordToken: hashedResetToken,
        forgotTokenExpiry: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    await sendMail({
      email: user.email,
      subject: "Reset Your Password",
      mailGenContent: forgotPasswordMailGenContent(user.username, resetLink),
    });
    track("[FORGOT PASSWORD] Reset email sent", { userId: user.id });
    res.status(200).json({ success: true, message: "Reset password link sent to email" });
  } catch (error) {
    logger.error("[FORGOT PASSWORD] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ Reset Password
const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .regex(/[a-z]/, "Must include lowercase letter")
    .regex(/[A-Z]/, "Must include uppercase letter")
    .regex(/[0-9]/, "Must include number")
    .regex(/[^a-zA-Z0-9]/, "Must include special character"),
});

export const resetPassword = async (req, res) => {
  const { token } = req.params;
  const parseResult = resetPasswordSchema.safeParse(req.body);
  if (!parseResult.success) {
    track("[RESET PASSWORD] Validation failed", parseResult.error.flatten());
    return res.status(400).json({ message: "Invalid input", errors: parseResult.error.flatten() });
  }
  const { password } = parseResult.data;
  track("[RESET PASSWORD] Request received", { token });
  try {
    const hashedToken = hashToken(token);
    const user = await db.user.findFirst({
      where: {
        forgotPasswordToken: hashedToken,
        forgotTokenExpiry: { gt: new Date() },
      },
    });
    if (!user) return res.status(404).json({ message: "Invalid or expired token" });
    const hashedPassword = await bcrypt.hash(password, 12);
    await db.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        forgotPasswordToken: null,
        forgotTokenExpiry: null,
      },
    });
    track("[RESET PASSWORD] Password reset successful", { userId: user.id });
    res.status(200).json({ success: true, message: "Password reset successful" });
  } catch (error) {
    logger.error("[RESET PASSWORD] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ Get Own Profile
export const getProfile = async (req, res) => {
  track("[PROFILE] Fetching own profile", { userId: req.user?.id });
  try {
    const user = await db.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        image: true,
        bio: true,
        isEmailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      track("[PROFILE] User not found", { userId: req.user.id });
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    logger.error("[PROFILE] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ Public Profile
export const getPublicProfile = async (req, res) => {
  const { id } = req.params;
  track("[PUBLIC PROFILE] Fetching public profile", { id });
  try {
    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        bio: true,
        createdAt: true,
      },
    });
    if (!user) {
      track("[PUBLIC PROFILE] User not found", { id });
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    logger.error("[PUBLIC PROFILE] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ Logout
export const logout = async (req, res) => {
  try {
    res.cookie("token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      expires: new Date(0),
    });
    res.cookie("refreshToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      expires: new Date(0),
    });
    track("[LOGOUT] Successful logout", { userId: req.user?.id });
    res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    logger.error("[LOGOUT] Internal error", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
