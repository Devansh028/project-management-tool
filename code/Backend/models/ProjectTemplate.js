import mongoose from "mongoose";

const projectTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: { type: String, default: "General" },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    structure: {
      columns: [{ name: String, color: String }],
      tasks: [{ title: String, description: String, priority: String, estimatedDays: Number }],
      milestones: [{ title: String, dayOffset: Number }],
    },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("ProjectTemplate", projectTemplateSchema);
