import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String },
    action: { type: String, required: true }, // e.g., "created", "updated", "deleted", "assigned"
    entityType: {
      type: String,
      enum: ["Project", "Task", "Team", "Workspace", "Comment", "Attachment", "User", "Milestone", "Document"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    entityTitle: { type: String },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
  },
  { timestamps: true }
);

export default mongoose.model("ActivityLog", activityLogSchema);
