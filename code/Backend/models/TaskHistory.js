import mongoose from "mongoose";

const taskHistorySchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    action: {
      type: String,
      enum: [
        "created",
        "updated",
        "assigned",
        "moved",
        "deleted",
        "commented",
        "attachment_added",
        "checklist_updated",
        "dependency_added",
      ],
      required: true,
    },
    details: {
      type: String,
      default: "",
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

const TaskHistory = mongoose.model("TaskHistory", taskHistorySchema);
export default TaskHistory;
