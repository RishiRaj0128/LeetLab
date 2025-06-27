import Mailgen from "mailgen";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { track, errorTrack } from "./logger.js";

dotenv.config();

// ✅ Mailgen Setup
const mailGenerator = new Mailgen({
  theme: "default",
  product: {
    name: "LeetLab",
    link: process.env.FRONTEND_URL || "https://leetlab.io",
  },
});

// ✅ Determine if MailDev is used
const isMailDev = process.env.MAIL_HOST === "localhost" || process.env.MAIL_PORT === "1025";

// ✅ Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT) || 587,
  secure: Number(process.env.MAIL_PORT) === 465, // Secure only if using port 465 (SSL)
  auth: isMailDev || !process.env.MAIL_USERNAME
    ? undefined
    : {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
});

// ✅ Verify SMTP Transporter (only once at startup)
transporter.verify((err, success) => {
  if (err) {
    errorTrack("❌ SMTP Transporter Error", { error: err.message });
    console.error("SMTP Transporter Error:", err.message); // Optional: debug log
  } else {
    track("✅ SMTP Transporter ready", { status: success });
    console.log("✅ SMTP verified and ready"); // Optional: debug log
  }
});

// ✅ Core Email Sender
export const sendMail = async ({ email, subject, mailGenContent }) => {
  const html = mailGenerator.generate(mailGenContent);
  const text = mailGenerator.generatePlaintext(mailGenContent);

  const mailOptions = {
    from: `"LeetLab" <${process.env.MAIL_SENDER || "noreply@leetlab.dev"}>`,
    to: email,
    subject,
    html,
    text,
  };

  try {
    await transporter.sendMail(mailOptions);
    track("📧 Email sent", { to: email, subject });
  } catch (error) {
    errorTrack("❌ Failed to send email", { to: email, error: error.message });
    throw new Error("Email delivery failed");
  }
};

// ✅ Email Verification Template
export const emailVerificationMailGenContent = (username, verificationUrl) => ({
  body: {
    name: username,
    intro: `Welcome to LeetLab, ${username}! 🎉`,
    table: {
      data: [
        { Step: "1️⃣ Register", Status: "✅ Done" },
        { Step: "2️⃣ Verify Email", Status: "⏳ Pending" },
        { Step: "3️⃣ Start Coding", Status: "🔒 Locked" },
      ],
      columns: {
        customWidth: { Step: "50%", Status: "50%" },
        customAlignment: { Step: "left", Status: "center" },
      },
    },
    action: {
      instructions: "Click the button below to verify your email:",
      button: {
        color: "#22BC66",
        text: "✅ Verify Email",
        link: verificationUrl,
      },
    },
    outro: "Need help? Just reply to this email — we're here for you.",
  },
});

// ✅ Forgot Password Template
export const forgotPasswordMailGenContent = (username, resetUrl) => ({
  body: {
    name: username,
    intro: "You requested a password reset.",
    action: {
      instructions: "Click below to reset your password:",
      button: {
        color: "#DC4D2F",
        text: "🔐 Reset Password",
        link: resetUrl,
      },
    },
    outro: "Didn't request this? You can safely ignore this email.",
  },
});
