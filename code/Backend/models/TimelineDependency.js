import mongoose from "mongoose";

const timelineDependencySchema = new mongoose.Schema(
  {
    predecessorId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    successorId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    type: {
      type: String,
      enum: ["FS", "SS", "FF", "SF"],
      default: "FS", // Finish to Start is industry standard default
    },
    lagDays: { type: Number, default: 0 }, // Positive for lag, negative for lead time
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Prevent duplicate dependency links between the exact same pair of tasks
timelineDependencySchema.index({ predecessorId: 1, successorId: 1 }, { unique: true });

export default mongoose.model("TimelineDependency", timelineDependencySchema);
