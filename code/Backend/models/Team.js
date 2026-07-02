import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    leadId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: {
          type: String,
          enum: ["Lead", "Member", "Viewer", "Contributor"],
          default: "Member",
        },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    projects: [{ type: mongoose.Schema.Types.ObjectId, ref: "Project" }],
  },
  { timestamps: true }
);

export default mongoose.model("Team", teamSchema);
