import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["pending", "achieved", "delayed"],
      default: "pending",
    },
    color: { type: String, default: "#f59e0b" }, // Amber color for milestones by default
    progress: { type: Number, default: 0, min: 0, max: 100 },
    position: { type: Number, default: 0 },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
  },
  { timestamps: true }
);

export default mongoose.model("Milestone", milestoneSchema);
