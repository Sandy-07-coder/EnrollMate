import express from "express";
import { rateLimit } from "express-rate-limit";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import User from "../models/User.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { signSessionToken, setAuthCookie, clearAuthCookie } from "../utils/jwt.js";
import { sanitizeUser } from "../utils/mask.js";

const router = express.Router();

// High IP cap so shared campus Wi-Fi (single NAT IP) isn't blocked during sign-in spikes
const googleLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please wait a few minutes." },
});

function isComingSoonActive() {
  return String(process.env.COMING_SOON || "").trim().toLowerCase() === "true";
}

function isAllowedDuringComingSoon(email) {
  if (!email) return false;
  const allowlist = String(process.env.PREVIEW_ALLOWLIST || "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.toLowerCase());
}

const googleSchema = z.object({
  idToken: z.string().min(10, "Google token required"),
});

router.post("/google", googleLoginLimiter, validateBody(googleSchema), async (req, res, next) => {
  try {
    const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
    if (!clientId || clientId.includes("your-google-client-id")) {
      return res.status(503).json({ error: "Google sign-in is not configured on backend" });
    }

    const googleClient = new OAuth2Client(clientId);
    const ticket = await googleClient.verifyIdToken({
      idToken: req.validated.idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.sub || !payload.email_verified) {
      return res.status(401).json({ error: "Unverified Google account" });
    }

    const email = payload.email.toLowerCase();
    if (isComingSoonActive() && !isAllowedDuringComingSoon(email)) {
      return res.status(403).json({
        error: "EnrollMate is launching soon. This Google account does not have preview access.",
      });
    }

    let user = await User.findOne({
      $or: [{ google_id: payload.sub }, { email }],
    });

    if (!user) {
      user = await User.create({
        email,
        google_id: payload.sub,
        last_login_at: new Date(),
      });
    } else {
      user.google_id = payload.sub;
      user.last_login_at = new Date();
      await user.save();
    }

    setAuthCookie(res, signSessionToken(user));
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  if (isComingSoonActive() && !isAllowedDuringComingSoon(req.user.email)) {
    clearAuthCookie(res);
    return res.status(403).json({
      error: "EnrollMate is launching soon. Preview access required.",
    });
  }
  return res.json({ user: sanitizeUser(req.user) });
});

export default router;
