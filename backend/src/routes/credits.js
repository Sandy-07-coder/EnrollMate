import express from "express";
import { z } from "zod";
import Student from "../models/Student.js";
import Course from "../models/Course.js";
import CurriculumRule from "../models/CurriculumRule.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { calculateCreditsSummary } from "../utils/creditsCalculator.js";
import { computeAcademicYear } from "../utils/mask.js";

const router = express.Router();
router.use(requireAuth);

const addCourseSchema = z.object({
  sem: z.string().min(1).max(16).transform((s) => s.trim().toLowerCase()),
  course_code: z.string().min(2).max(24).transform((s) => s.trim().toUpperCase()),
});

const confirmSemSchema = z.object({
  sem: z.string().min(1).max(16).transform((s) => s.trim().toLowerCase()),
});

async function loadStudentContext(user) {
  let dept = null;
  let batch = null;
  let regulation = "r24";
  let entry_type = user.entry_type || "regular";
  let student_name = null;
  let officialCompleted = {};

  if (user.register_number && user.verification_status === "verified") {
    const student = await Student.findOne({ register_number: user.register_number });
    if (student) {
      dept = student.dept;
      batch = student.batch;
      regulation = student.regulation;
      entry_type = user.entry_type || student.entry_type;
      student_name = student.student_name;
      officialCompleted = student.completed_courses || {};
    }
  }

  if (!dept && user.manual_profile?.dept) {
    dept = user.manual_profile.dept;
    batch = user.manual_profile.batch;
    regulation = user.manual_profile.regulation || "r24";
    officialCompleted = user.manual_profile.completed_courses || {};
  }

  return { dept, batch, regulation, entry_type, student_name, officialCompleted };
}

router.get("/summary", async (req, res, next) => {
  try {
    const ctx = await loadStudentContext(req.user);
    if (!ctx.dept) {
      return res.json({
        linked: false,
        verification_status: req.user.verification_status,
        summary: null,
      });
    }

    const courses = await Course.find({ dept: ctx.dept, is_active: true }).lean();
    const rule = await CurriculumRule.findOne({
      dept: ctx.dept,
      regulation: ctx.regulation,
      entry_type: ctx.entry_type,
      batch_from: { $lte: ctx.batch || 2026 },
    })
      .sort({ batch_from: -1 })
      .lean();

    const summary = calculateCreditsSummary({
      officialCompleted: ctx.officialCompleted,
      overrides: req.user.course_overrides,
      confirmedSemesters: req.user.confirmed_semesters || [],
      courses,
      rule,
    });

    return res.json({
      linked: true,
      verification_status: req.user.verification_status,
      profile: {
        register_number: req.user.register_number,
        student_name: ctx.student_name,
        dept: ctx.dept,
        batch: ctx.batch,
        year: computeAcademicYear(ctx.batch, ctx.entry_type),
        regulation: ctx.regulation,
        entry_type: ctx.entry_type,
      },
      summary,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/courses", validateBody(addCourseSchema), async (req, res, next) => {
  try {
    const { sem, course_code } = req.validated;

    // Remove from removed list if student re-adds a previously hidden course
    req.user.course_overrides.removed = (req.user.course_overrides.removed || []).filter(
      (c) => c !== course_code
    );

    const exists = (req.user.course_overrides.added || []).some(
      (item) => item.course_code === course_code
    );
    if (!exists) {
      req.user.course_overrides.added.push({ sem, course_code });
    } else {
      req.user.course_overrides.added = req.user.course_overrides.added.map((item) =>
        item.course_code === course_code ? { sem, course_code } : item
      );
    }

    await req.user.save();
    return res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete("/courses/:code", async (req, res, next) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase();
    if (!code) {
      return res.status(400).json({ error: "Course code required" });
    }

    req.user.course_overrides.added = (req.user.course_overrides.added || []).filter(
      (item) => item.course_code !== code
    );
    if (!(req.user.course_overrides.removed || []).includes(code)) {
      req.user.course_overrides.removed.push(code);
    }

    await req.user.save();
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post("/confirm-semester", validateBody(confirmSemSchema), async (req, res, next) => {
  try {
    const { sem } = req.validated;
    const current = new Set((req.user.confirmed_semesters || []).map((s) => s.toLowerCase()));
    current.add(sem);
    req.user.confirmed_semesters = [...current];
    req.user.credits_confirmed_at = new Date();
    await req.user.save();
    return res.json({ ok: true, confirmed_semesters: req.user.confirmed_semesters });
  } catch (err) {
    next(err);
  }
});

export default router;
