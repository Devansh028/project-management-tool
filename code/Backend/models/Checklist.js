import mongoose from "mongoose";

const checklistItemSchema = new mongoose.Schema({
  text: { type: String, required: true },
  completed: { type: Boolean, default: false },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  dueDate: { type: Date },
  children: [
    {
      text: { type: String, required: true },
      completed: { type: Boolean, default: false },
    },
  ],
});

const checklistSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      default: "Checklist",
    },
    items: [checklistItemSchema],
    progressPercentage: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Pre-save hook to calculate progress
checklistSchema.pre("save", function (next) {
  if (this.items && this.items.length > 0) {
    let total = 0;
    let completed = 0;
    this.items.forEach((item) => {
      total++;
      if (item.completed) completed++;
      if (item.children && item.children.length > 0) {
        item.children.forEach((child) => {
          total++;
          if (child.completed) completed++;
        });
      }
    });
    this.progressPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  } else {
    this.progressPercentage = 0;
  }
  next();
});

const Checklist = mongoose.model("Checklist", checklistSchema);
export default Checklist;
