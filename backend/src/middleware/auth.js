import User from "../models/User.js";
import { getTokenFromCookie, verifySessionToken } from "../utils/jwt.js";

export async function requireAuth(req, res, next) {
  try {
    const token = getTokenFromCookie(req);
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const payload = verifySessionToken(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: "Invalid session" });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}
