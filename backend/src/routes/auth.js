import express from "express";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import User from "../models/User.js";
import AuthToken from "../models/AuthToken.js";
import { validateBody } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import {
  signSessionToken,
  setAuthCookie,
  clearAuthCookie,
  createRawToken,
  hashToken,
} from "../utils/jwt.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "../utils/email.js";
import { sanitizeUser } from "../utils/mask.js";

const router = express.Router();

const registerSchema = z.object({
  email: z.string().email("Valid email required").transform((s) => s.trim().toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const loginSchema = z.object({
  email: z.string().email("Valid email required").transform((s) => s.trim().toLowerCase()),
  password: z.string().min(1, "Password required").max(128),
});

const googleSchema = z.object({
  idToken: z.string().min(10, "Google token required"),
});

const tokenSchema = z.object({
  token: z.string().min(16, "Invalid token"),
});

const emailOnlySchema = z.object({
  email: z.string().email("Valid email required").transform((s) => s.trim().toLowerCase()),
});

const resetSchema = z.object({
  token: z.string().min(16, "Invalid token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

async function issueToken(userId, type, ttlMs) {
  const raw = createRawToken();
  await AuthToken.create({
    user_id: userId,
    type,
    token_hash: hashToken(raw),
    expires_at: new Date(Date.now() + ttlMs),
  });
  return raw;
}

router.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validated;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "Account already exists for this email" });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email,
      password_hash,
      auth_providers: ["local"],
      email_verified: false,
    });

    const rawToken = await issueToken(user._id, "email_verify", 24 * 60 * 60 * 1000);
    await sendVerificationEmail(email, rawToken);

    return res.status(201).json({
      message: "Confirmation email sent. Please verify your inbox.",
    });
  } catch (err) {
    next(err);
  }
});

router.post("/verify-email", validateBody(tokenSchema), async (req, res, next) => {
  try {
    const token_hash = hashToken(req.validated.token);
    const doc = await AuthToken.findOne({
      token_hash,
      type: "email_verify",
      used_at: null,
      expires_at: { $gt: new Date() },
    });

    if (!doc) {
      return res.status(400).json({ error: "Invalid or expired verification link" });
    }

    doc.used_at = new Date();
    await doc.save();

    const user = await User.findByIdAndUpdate(
      doc.user_id,
      { $set: { email_verified: true, last_login_at: new Date() } },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    setAuthCookie(res, signSessionToken(user));
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/resend-verification", validateBody(emailOnlySchema), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.validated.email });
    if (user && !user.email_verified) {
      const rawToken = await issueToken(user._id, "email_verify", 24 * 60 * 60 * 1000);
      await sendVerificationEmail(user.email, rawToken);
    }
    // Always return generic success to avoid email enumeration
    return res.json({ message: "If the account exists, a confirmation link was sent." });
  } catch (err) {
    next(err);
  }
});

router.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validated;
    const user = await User.findOne({ email }).select("+password_hash");
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!user.email_verified) {
      return res.status(403).json({
        error: "Please verify your email first",
        code: "EMAIL_NOT_VERIFIED",
      });
    }

    user.last_login_at = new Date();
    await user.save();

    setAuthCookie(res, signSessionToken(user));
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/google", validateBody(googleSchema), async (req, res, next) => {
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
    let user = await User.findOne({
      $or: [{ google_id: payload.sub }, { email }],
    });

    if (!user) {
      user = await User.create({
        email,
        google_id: payload.sub,
        auth_providers: ["google"],
        email_verified: true,
        last_login_at: new Date(),
      });
    } else {
      if (!user.google_id) user.google_id = payload.sub;
      if (!user.auth_providers.includes("google")) user.auth_providers.push("google");
      user.email_verified = true;
      user.last_login_at = new Date();
      await user.save();
    }

    setAuthCookie(res, signSessionToken(user));
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/forgot-password", validateBody(emailOnlySchema), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.validated.email });
    if (user) {
      const rawToken = await issueToken(user._id, "password_reset", 60 * 60 * 1000);
      await sendPasswordResetEmail(user.email, rawToken);
    }
    return res.json({ message: "If the account exists, a reset link was sent." });
  } catch (err) {
    next(err);
  }
});

router.post("/reset-password", validateBody(resetSchema), async (req, res, next) => {
  try {
    const token_hash = hashToken(req.validated.token);
    const doc = await AuthToken.findOne({
      token_hash,
      type: "password_reset",
      used_at: null,
      expires_at: { $gt: new Date() },
    });

    if (!doc) {
      return res.status(400).json({ error: "Invalid or expired reset link" });
    }

    const password_hash = await bcrypt.hash(req.validated.password, 12);
    const user = await User.findById(doc.user_id).select("+password_hash");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.password_hash = password_hash;
    if (!user.auth_providers.includes("local")) user.auth_providers.push("local");
    user.email_verified = true;
    await user.save();

    doc.used_at = new Date();
    await doc.save();

    return res.json({ message: "Password updated. You can sign in now." });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

export default router;
