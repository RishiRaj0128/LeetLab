import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import csurf from "csurf";
import session from "express-session";
import passport from "passport";
import { EventEmitter } from "events";
import authRoutes from "./routes/auth.routes.js";

// ✅ Load Google & Discord strategies (not routes!)
import "./config/passport-google.js";
import "./config/passport-discord.js";

// ✅ Load environment variables
dotenv.config();

const app = express();
EventEmitter.defaultMaxListeners = 20; // Avoid memory warning

// 🔐 Secure HTTP headers
app.use(helmet());

// 🌐 CORS - Allow frontend origin
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

// 🍪 Cookie Parser
app.use(cookieParser());

// 🧠 Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🔐 Express Session (Required for OAuth)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "leetlab-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// 🔑 Passport Initialization
app.use(passport.initialize());
app.use(passport.session());

// 🛡️ CSRF Protection (only in production)
if (process.env.NODE_ENV === "production") {
  const csrfProtection = csurf({
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    },
  });

  app.use(csrfProtection);

  app.use((req, res, next) => {
    res.cookie("XSRF-TOKEN", req.csrfToken(), {
      httpOnly: false,
      secure: true,
      sameSite: "strict",
    });
    next();
  });
}

// ✅ Health Check
app.get("/", (_req, res) => {
  res.send("Welcome to LeetLab 🔥 - Backend is running");
});

// 🛡️ Local Auth
app.use("/api/v1/auth", authRoutes);

// 🧑‍💻 Google OAuth
app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${process.env.FRONTEND_URL}/login`,
    successRedirect: `${process.env.FRONTEND_URL}/dashboard`,
  })
);

// 🧑‍🚀 Discord OAuth
app.get("/auth/discord", passport.authenticate("discord"));

app.get(
  "/auth/discord/callback",
  passport.authenticate("discord", {
    failureRedirect: `${process.env.FRONTEND_URL}/login`,
    successRedirect: `${process.env.FRONTEND_URL}/dashboard`,
  })
);

// ✅ Start Server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
