import mongoose from "mongoose";

const savedCourseSchema = new mongoose.Schema(
  {
    course_code: { type: String, required: true, uppercase: true, trim: true },
    code_19: { type: String, default: null, uppercase: true, trim: true },
    code_24: { type: String, default: null, uppercase: true, trim: true },
    display_name: { type: String, required: true, trim: true },
    credits: { type: Number, default: 0, min: 0 },
    category: { type: String, default: null, uppercase: true, trim: true },
  },
  { _id: false }
);

const savedListSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    client_id: {
      type: String,
      default: null,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    courses: {
      type: [savedCourseSchema],
      default: [],
    },
    preferences: {
      free_days: { type: [String], default: [] },
      free_times: { type: [String], default: [] },
      faculty_by_course: {
        type: Map,
        of: [String],
        default: () => new Map(),
      },
      strict_mode: { type: Boolean, default: false },
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

savedListSchema.index({ user_id: 1, updated_at: -1 });
savedListSchema.index(
  { user_id: 1, client_id: 1 },
  { unique: true, partialFilterExpression: { client_id: { $type: "string" } } }
);

export default mongoose.model("SavedList", savedListSchema);
