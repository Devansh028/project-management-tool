import mongoose from "mongoose";

const kanbanColumnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    position: { type: Number, default: 0 },
    color: { type: String, default: "#6366f1" },
    wipLimit: { type: Number, default: 0 }, // 0 means unlimited
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: "KanbanBoard", required: true },
    tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
  },
  { timestamps: true }
);

export default mongoose.model("KanbanColumn", kanbanColumnSchema);
