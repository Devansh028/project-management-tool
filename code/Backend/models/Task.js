import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: ["todo", "inProgress", "completed", "in progress", "review", "archived"],
      required: true,
      default: "todo",
    },
    position: { type: Number, default: 0 },
    subtasks: [
      {
        title: { type: String },
        completed: { type: Boolean, default: false },
        assignedTo: { type: String },
      },
    ],
    userName: { type: String },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    date: { type: String }, // Legacy string date support
    dueDate: { type: Date },
    assigneduser: { type: String },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    labels: { type: [String], default: [] },
    commentCount: { type: Number, default: 0 },
    attachmentCount: { type: Number, default: 0 },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: "KanbanBoard" },
    columnId: { type: mongoose.Schema.Types.ObjectId, ref: "KanbanColumn" },
    checklist: [
      {
        text: String,
        isCompleted: { type: Boolean, default: false },
      },
    ],
    isRecurring: { type: Boolean, default: false },
    recurringInterval: {
      type: String,
      enum: ["daily", "weekly", "monthly", "yearly", "custom", "none"],
      default: "none",
    },
    recurringCustomDays: { type: Number, default: 1 },
    nextDueDate: { type: Date },
    customFields: [
      {
        key: String,
        name: String,
        fieldType: { type: String, default: "text" }, // 'text', 'number', 'dropdown', 'date', 'checkbox', 'user', 'color', 'url'
        value: mongoose.Schema.Types.Mixed,
      },
    ],
    coverImage: { type: String },
    swimlane: { type: String, default: "Default" },
    wipOverride: { type: Boolean, default: false },
    registrationDate: {
      type: String,
      default: () => new Date().toLocaleDateString("hi-IN"),
    },
    // Enterprise Time Tracking & Estimation Fields
    estimatedHours: { type: Number, default: 0, min: 0 },
    actualHours: { type: Number, default: 0, min: 0 },
    remainingHours: { type: Number, default: 0 },
    overtime: { type: Number, default: 0 },
    efficiency: { type: Number, default: 100 }, // Percentage
    activeTimerId: { type: mongoose.Schema.Types.ObjectId, ref: "TimeEntry", default: null },
  },
  { timestamps: true }
);

// Pre-save hook to recalculate remaining hours, overtime, and efficiency
taskSchema.pre("save", function (next) {
  const est = Number(this.estimatedHours) || 0;
  const act = Number(this.actualHours) || 0;

  if (act > est && est > 0) {
    this.overtime = Number((act - est).toFixed(2));
    this.remainingHours = 0;
  } else {
    this.overtime = 0;
    this.remainingHours = Number((Math.max(0, est - act)).toFixed(2));
  }

  if (est > 0 && act > 0) {
    // Efficiency: (Estimated / Actual) * 100 capped at 200%
    this.efficiency = Math.min(200, Math.round((est / act) * 100));
  } else if (act === 0) {
    this.efficiency = 100;
  }

  next();
});

export default mongoose.model("Task", taskSchema);
