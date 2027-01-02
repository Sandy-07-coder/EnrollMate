import mongoose from "mongoose";

const mappingRequestSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    register_number: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    entry_type: {
      type: String,
      enum: ["regular", "lateral"],
      required: true,
    },
    type: {
      type: String,
      enum: ["missing", "dispute"],
      required: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    admin_note: {
      type: String,
      default: null,
      trim: true,
      maxlength: 300,
    },
    resolved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolved_at: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

mappingRequestSchema.index({ status: 1, created_at: 1 });

export default mongoose.model("MappingRequest", mappingRequestSchema);
