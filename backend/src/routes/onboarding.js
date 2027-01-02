import express from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import Student from "../models/Student.js";
import User from "../models/User.js";
import MappingRequest from "../models/MappingRequest.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { maskEmail, computeAcademicYear, sanitizeUser } from "../utils/mask.js";

const router = express.Router();
router.use(requireAuth);

// Keyed per authenticated user so students on shared campus Wi-Fi don't block each other
const onboardingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes." },
});
router.use(onboardingLimiter);

const lookupSchema = z.object({
  register_number: z.string().min(6).max(20).transform((s) => s.trim().toUpperCase()),
  entry_type: z.enum(["regular", "lateral"]).default("regular"),
});

const manualSchema = z.object({
  register_number: z.string().max(20).optional().nullable(),
  dept: z.string().min(2).max(16).transform((s) => s.trim().toUpperCase()),
  batch: z.number().int().min(2019).max(2035),
  regulation: z.enum(["r19", "r24"]).default("r24"),
  entry_type: z.enum(["regular", "lateral"]).default("regular"),
});

const requestSchema = z.object({
  register_number: z.string().min(6).max(20).transform((s) => s.trim().toUpperCase()),
  entry_type: z.enum(["regular", "lateral"]).default("regular"),
  type: z.enum(["missing", "dispute"]),
  note: z.string().max(300).optional().default(""),
});

router.post("/lookup", validateBody(lookupSchema), async (req, res, next) => {
  try {
    const { register_number, entry_type } = req.validated;

    const existingOwner = await User.findOne({ register_number });
    if (existingOwner && String(existingOwner._id) !== String(req.user._id)) {
      return res.status(409).json({
        status: "already_mapped",
        masked_email: maskEmail(existingOwner.email),
      });
    }

    const student = await Student.findOne({ register_number });
    if (!student) {
      return res.status(404).json({
        status: "not_found",
      });
    }

    const resolvedEntry = entry_type || student.entry_type;

    // User is already authenticated via Google — return student details for confirmation
    return res.json({
      status: "available",
      preview: {
        register_number: student.register_number,
        student_name: student.student_name,
        dept: student.dept,
        batch: student.batch,
        year: computeAcademicYear(student.batch, resolvedEntry),
        regulation: student.regulation,
        entry_type: resolvedEntry,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/confirm", validateBody(lookupSchema), async (req, res, next) => {
  try {
    const { register_number, entry_type } = req.validated;

    const student = await Student.findOne({ register_number });
    if (!student) {
      return res.status(404).json({ error: "Register number not found" });
    }

    const existingOwner = await User.findOne({ register_number });
    if (existingOwner && String(existingOwner._id) !== String(req.user._id)) {
      return res.status(409).json({
        error: "Register number is already linked to another account",
        masked_email: maskEmail(existingOwner.email),
      });
    }

    req.user.register_number = register_number;
    req.user.entry_type = entry_type;
    req.user.verification_status = "verified";
    req.user.confirmed_at = new Date();
    await req.user.save();

    return res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Register number is already linked" });
    }
    next(err);
  }
});

router.post("/manual", validateBody(manualSchema), async (req, res, next) => {
  try {
    const { dept, batch, regulation, entry_type } = req.validated;
    req.user.entry_type = entry_type;
    req.user.verification_status = "self_reported";
    req.user.manual_profile = {
      dept,
      batch,
      regulation,
      completed_courses: req.user.manual_profile?.completed_courses || new Map(),
    };
    await req.user.save();

    return res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
});

router.post("/request", validateBody(requestSchema), async (req, res, next) => {
  try {
    const { register_number, entry_type, type, note } = req.validated;

    const existingPending = await MappingRequest.findOne({
      user_id: req.user._id,
      register_number,
      status: "pending",
    });
    if (existingPending) {
      return res.json({ request: existingPending, duplicate: true });
    }

    const created = await MappingRequest.create({
      user_id: req.user._id,
      register_number,
      entry_type,
      type,
      note,
    });

    if (req.user.verification_status === "unmapped") {
      req.user.verification_status = "pending_review";
      await req.user.save();
    }

    return res.status(201).json({ request: created, user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
});

export default router;
