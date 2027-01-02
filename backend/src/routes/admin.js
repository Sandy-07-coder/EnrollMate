import express from "express";
import { z } from "zod";
import User from "../models/User.js";
import Student from "../models/Student.js";
import MappingRequest from "../models/MappingRequest.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = express.Router();
router.use(requireAuth, requireAdmin);

const resolveSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  admin_note: z.string().max(300).optional().default(""),
});

router.get("/stats", async (_req, res, next) => {
  try {
    const [totalUsers, verifiedUsers, totalStudents, pendingRequests] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ verification_status: "verified" }),
      Student.countDocuments(),
      MappingRequest.countDocuments({ status: "pending" }),
    ]);

    return res.json({
      total_users: totalUsers,
      verified_users: verifiedUsers,
      total_students: totalStudents,
      pending_requests: pendingRequests,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/requests", async (req, res, next) => {
  try {
    const status = String(req.query.status || "pending");
    const filter = ["pending", "approved", "rejected"].includes(status) ? { status } : {};
    const requests = await MappingRequest.find(filter)
      .populate("user_id", "email verification_status register_number")
      .sort({ created_at: -1 })
      .limit(100)
      .lean();
    return res.json({ requests });
  } catch (err) {
    next(err);
  }
});

router.patch("/requests/:id", validateBody(resolveSchema), async (req, res, next) => {
  try {
    const { status, admin_note } = req.validated;
    const doc = await MappingRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Request not found" });

    doc.status = status;
    doc.admin_note = admin_note || null;
    doc.resolved_by = req.user._id;
    doc.resolved_at = new Date();
    await doc.save();

    if (status === "approved") {
      // Unlink previous owner on approved dispute before binding new owner
      if (doc.type === "dispute") {
        await User.updateMany(
          { register_number: doc.register_number, _id: { $ne: doc.user_id } },
          {
            $set: {
              register_number: null,
              verification_status: "unmapped",
              confirmed_at: null,
            },
          }
        );
      }

      const studentExists = await Student.exists({ register_number: doc.register_number });
      await User.findByIdAndUpdate(doc.user_id, {
        $set: {
          register_number: doc.register_number,
          entry_type: doc.entry_type,
          verification_status: studentExists ? "verified" : "self_reported",
          confirmed_at: new Date(),
        },
      });
    } else if (status === "rejected") {
      const owner = await User.findById(doc.user_id);
      if (owner && owner.verification_status === "pending_review") {
        owner.verification_status = owner.manual_profile?.dept ? "self_reported" : "unmapped";
        await owner.save();
      }
    }

    return res.json({ request: doc });
  } catch (err) {
    next(err);
  }
});

export default router;
