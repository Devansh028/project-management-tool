import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: { type: String },
    status: {
      type: String,
      enum: ["todo", "in progress", "review", "completed", "archived"],
      default: "in progress",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    startDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    date: { type: String }, // Legacy string date support
    progress: { type: Number, default: 0, min: 0, max: 100 },
    isArchived: { type: Boolean, default: false },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
    templateId: { type: mongoose.Schema.Types.ObjectId, ref: "ProjectTemplate" },
    labels: [{ type: String }],
    customFields: [
      {
        key: String,
        value: mongoose.Schema.Types.Mixed,
      },
    ],
    commentCount: { type: Number, default: 0 },
    // Enterprise Project Time Rollup Fields
    totalProjectHours: { type: Number, default: 0 }, // Estimated total hours across tasks
    completedHours: { type: Number, default: 0 }, // Actual logged hours across tasks
    remainingHours: { type: Number, default: 0 },
    avgDailyHours: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Pre-save hook to calculate remaining hours
projectSchema.pre("save", function (next) {
  const tot = Number(this.totalProjectHours) || 0;
  const comp = Number(this.completedHours) || 0;
  this.remainingHours = Number((Math.max(0, tot - comp)).toFixed(2));
  next();
});

export default mongoose.model("Project", projectSchema);
