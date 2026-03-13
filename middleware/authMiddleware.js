const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

const requireAuth = async (req, res, next) => {
  try {
    const bearer = String(req.headers.authorization || "");
    const tokenFromHeader = bearer.startsWith("Bearer ") ? bearer.slice(7).trim() : "";
    const token = req.cookies?.[env.authCookieName] || tokenFromHeader;

    console.log("[auth] requireAuth", {
      method: req.method,
      path: req.originalUrl,
      hasCookieToken: Boolean(req.cookies?.[env.authCookieName]),
      hasHeaderToken: Boolean(tokenFromHeader)
    });

    if (!token) {
      console.log("[auth] missing token", { path: req.originalUrl });
      return res.status(401).json({ message: "Authentication required." });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).lean();

    if (!user) {
      console.log("[auth] user not found for token", { sub: payload.sub, path: req.originalUrl });
      return res.status(401).json({ message: "Invalid authentication token." });
    }

    console.log("[auth] authenticated", {
      path: req.originalUrl,
      userId: String(user._id),
      role: user.role
    });
    req.user = user;
    return next();
  } catch (error) {
    console.error("[auth] requireAuth failed", {
      path: req.originalUrl,
      message: error.message
    });
    return res.status(401).json({ message: "Invalid authentication token." });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required." });
  }

  return next();
};

module.exports = {
  requireAdmin,
  requireAuth
};
