import mongoose from "mongoose";

const categoryRuleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    label: { type: String, required: true, trim: true },
    required_credits: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const curriculumRuleSchema = new mongoose.Schema(
  {
    dept: { type: String, required: true, uppercase: true, trim: true },
    regulation: { type: String, enum: ["r19", "r24"], required: true },
    batch_from: { type: Number, required: true },
    entry_type: { type: String, enum: ["regular", "lateral"], required: true },
    total_required_credits: { type: Number, required: true, min: 0 },
    categories: { type: [categoryRuleSchema], default: [] },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);

curriculumRuleSchema.index(
  { dept: 1, regulation: 1, entry_type: 1, batch_from: -1 },
  { unique: true }
);

export default mongoose.model("CurriculumRule", curriculumRuleSchema);
