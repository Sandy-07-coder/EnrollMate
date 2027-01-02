import express from "express";
import { z } from "zod";
import SavedList from "../models/SavedList.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = express.Router();
router.use(requireAuth);

const courseItemSchema = z.object({
  course_code: z.string().min(1).max(32),
  code_19: z.string().max(32).nullable().optional().default(null),
  code_24: z.string().max(32).nullable().optional().default(null),
  display_name: z.string().min(1).max(120),
  credits: z.number().min(0).max(20).optional().default(0),
  category: z.string().max(40).nullable().optional().default(null),
});

const listPayloadSchema = z.object({
  client_id: z.string().max(64).nullable().optional().default(null),
  name: z.string().min(1).max(60),
  courses: z.array(courseItemSchema).max(15),
  preferences: z
    .object({
      free_days: z.array(z.string()).max(6).default([]),
      free_times: z.array(z.string()).max(4).default([]),
      faculty_by_course: z.record(z.string(), z.array(z.string()).max(10)).default({}),
      strict_mode: z.boolean().default(false),
    })
    .default({ free_days: [], free_times: [], faculty_by_course: {}, strict_mode: false }),
});

const syncSchema = z.object({
  lists: z.array(listPayloadSchema).max(50),
});

router.get("/", async (req, res, next) => {
  try {
    const lists = await SavedList.find({ user_id: req.user._id })
      .sort({ updated_at: -1 })
      .lean();
    return res.json({ lists });
  } catch (err) {
    next(err);
  }
});

router.post("/", validateBody(listPayloadSchema), async (req, res, next) => {
  try {
    const created = await SavedList.create({
      user_id: req.user._id,
      ...req.validated,
    });
    return res.status(201).json({ list: created });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", validateBody(listPayloadSchema.partial()), async (req, res, next) => {
  try {
    const updated = await SavedList.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { $set: req.validated },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "List not found" });
    return res.json({ list: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await SavedList.findOneAndDelete({
      _id: req.params.id,
      user_id: req.user._id,
    });
    if (!deleted) return res.status(404).json({ error: "List not found" });
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post("/sync", validateBody(syncSchema), async (req, res, next) => {
  try {
    const ops = req.validated.lists
      .filter((l) => Boolean(l.client_id))
      .map((l) => ({
        updateOne: {
          filter: { user_id: req.user._id, client_id: l.client_id },
          update: {
            $set: {
              name: l.name,
              courses: l.courses,
              preferences: l.preferences,
            },
            $setOnInsert: {
              user_id: req.user._id,
              client_id: l.client_id,
            },
          },
          upsert: true,
        },
      }));

    if (ops.length > 0) {
      await SavedList.bulkWrite(ops);
    }

    const lists = await SavedList.find({ user_id: req.user._id })
      .sort({ updated_at: -1 })
      .lean();
    return res.json({ synced: ops.length, lists });
  } catch (err) {
    next(err);
  }
});

export default router;
