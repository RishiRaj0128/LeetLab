import jwt from 'jsonwebtoken';
import { db } from '../libs/db.js';
import { track } from '../utils/logger.js';

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      track("[AUTH] No token provided");
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    // ✅ Decode JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    track("[AUTH] Token decoded", decoded);

    // ✅ Fetch user
    const user = await db.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true, // ✅ changed from fullname to name
        username: true,
        email: true,
        role: true,
        isEmailVerified: true,
      },
    });

    if (!user) {
      track("[AUTH] User not found", { userId: decoded.id });
      return res.status(401).json({ message: "Unauthorized: User not found" });
    }

    if (!user.isEmailVerified) {
      track("[AUTH] Email not verified", { userId: user.id });
      return res.status(403).json({ message: "Please verify your email first" });
    }

    req.user = user;
    track("[AUTH] User authenticated", { userId: user.id });
    next();
  } catch (error) {
    track("[AUTH] Token error", { message: error.message });
    return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      track("[AUTHZ] Access denied", { userId: req.user.id, requiredRoles: roles });
      return res.status(403).json({ message: "Access denied: insufficient permissions" });
    }
    next();
  };
};
