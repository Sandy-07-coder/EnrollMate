import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    dept: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    course_code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    code_19: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    code_24: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },
    course_name: {
      type: String,
      required: true,
      trim: true,
    },
    short_name: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    credits: {
      type: Number,
      required: true,
      min: 0,
    },
    prerequisites: {
      type: [String],
      default: [],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

courseSchema.index({ dept: 1, course_code: 1 }, { unique: true });
courseSchema.index({ code_19: 1 }, { partialFilterExpression: { code_19: { $type: "string" } } });
courseSchema.index({ code_24: 1 }, { partialFilterExpression: { code_24: { $type: "string" } } });

export default mongoose.model("Course", courseSchema);
