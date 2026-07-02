import mongoose from "mongoose";

const customFieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fieldType: {
      type: String,
      enum: ["text", "number", "date", "select", "boolean"],
      required: true,
    },
    options: [{ type: String }], // For select type
    entityType: {
      type: String,
      enum: ["Project", "Task"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId }, // Specific project or workspace
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    isRequired: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("CustomField", customFieldSchema);
