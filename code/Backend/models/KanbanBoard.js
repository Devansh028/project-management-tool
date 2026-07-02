import mongoose from "mongoose";

const kanbanBoardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    columns: [{ type: mongoose.Schema.Types.ObjectId, ref: "KanbanColumn" }],
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("KanbanBoard", kanbanBoardSchema);
