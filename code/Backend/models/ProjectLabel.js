import mongoose from "mongoose";

const projectLabelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    color: { type: String, default: "#3b82f6" },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
  },
  { timestamps: true }
);

export default mongoose.model("ProjectLabel", projectLabelSchema);
