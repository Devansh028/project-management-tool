import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: {
          type: String,
          enum: ["Owner", "Admin", "Member", "Guest"],
          default: "Member",
        },
      },
    ],
    settings: {
      isPublic: { type: Boolean, default: false },
      allowGuestAccess: { type: Boolean, default: true },
      defaultRole: { type: String, default: "Member" },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Workspace", workspaceSchema);
