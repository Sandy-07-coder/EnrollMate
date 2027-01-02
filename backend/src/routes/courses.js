import express from "express";
import Course from "../models/Course.js";

const router = express.Router();

// Public catalog endpoint (no student PII)
router.get("/", async (req, res, next) => {
  try {
    const dept = String(req.query.dept || "CSE").trim().toUpperCase();
    const courses = await Course.find({ dept, is_active: true })
      .sort({ course_name: 1 })
      .lean();
    return res.json({ dept, courses });
  } catch (err) {
    next(err);
  }
});

export default router;
