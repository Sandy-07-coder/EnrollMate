import mongoose from "mongoose";

const overrideAddedSchema = new mongoose.Schema(
  {
    sem: { type: String, required: true, trim: true, lowercase: true },
    course_code: { type: String, required: true, uppercase: true, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    google_id: {
      type: String,
      required: true,
      unique: true,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },

    // Student mapping (nullable so returning users / skipped onboarding stay safe)
    register_number: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    entry_type: {
      type: String,
      enum: ["regular", "lateral"],
      default: null,
    },
    verification_status: {
      type: String,
      enum: ["unmapped", "verified", "self_reported", "pending_review"],
      default: "unmapped",
    },
    confirmed_at: {
      type: Date,
      default: null,
    },

    // Semester-by-semester completion confirmations (e.g., ["sem1", "sem2"])
    confirmed_semesters: {
      type: [String],
      default: [],
    },
    credits_confirmed_at: {
      type: Date,
      default: null,
    },

    // Used when student isn't in official `students` Excel yet
    manual_profile: {
      dept: { type: String, uppercase: true, trim: true, default: null },
      batch: { type: Number, default: null },
      regulation: { type: String, enum: ["r19", "r24"], default: "r24" },
      completed_courses: {
        type: Map,
        of: [String],
        default: () => new Map(),
      },
    },

    // Non-destructive student corrections (preserved across Excel re-imports)
    course_overrides: {
      added: { type: [overrideAddedSchema], default: [] },
      removed: { type: [String], default: [] },
    },

    last_login_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

userSchema.index(
  { register_number: 1 },
  { unique: true, partialFilterExpression: { register_number: { $type: "string" } } }
);

export default mongoose.model("User", userSchema);
