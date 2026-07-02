import mongoose from "mongoose";

const taskDependencySchema = new mongoose.Schema(
  {
    sourceTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    targetTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["blocking", "waiting", "related", "duplicate", "child", "parent"],
      default: "related",
      required: true,
    },
  },
  { timestamps: true }
);

const TaskDependency = mongoose.model("TaskDependency", taskDependencySchema);
export default TaskDependency;
