import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    register_number: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    student_name: {
      type: String,
      required: true,
      trim: true,
    },
    college_email: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    dept: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    batch: {
      type: Number,
      required: true,
    },
    // SBC / FC student track group (1 or 2)
    batch_group: {
      type: Number,
      enum: [1, 2],
      default: null,
    },
    regulation: {
      type: String,
      enum: ["r19", "r24"],
      default: "r24",
    },
    entry_type: {
      type: String,
      enum: ["regular", "lateral"],
      default: "regular",
    },
    completed_courses: {
      type: Map,
      of: [String],
      default: () => new Map(),
    },
    source: {
      type: String,
      default: "excel_import",
    },
    imported_at: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);

studentSchema.index({ dept: 1, batch: 1, entry_type: 1 });

export default mongoose.model("Student", studentSchema);
