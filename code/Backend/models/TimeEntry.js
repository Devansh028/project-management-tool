import mongoose from "mongoose";

const timeEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    description: { type: String, default: "" },
    startTime: { type: Date, required: true, default: Date.now },
    endTime: { type: Date },
    duration: { type: Number, default: 0 }, // Total duration in minutes
    breakTime: { type: Number, default: 0 }, // Break time in minutes
    isRunning: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["running", "paused", "completed"],
      default: "completed",
    },
    type: {
      type: String,
      enum: ["manual", "timer"],
      default: "manual",
    },
    workCategory: {
      type: String,
      enum: [
        "Development",
        "Design",
        "Meeting",
        "Research",
        "Testing",
        "DevOps",
        "Management",
        "Other",
      ],
      default: "Development",
    },
    billable: { type: Boolean, default: true },
    nonBillable: { type: Boolean, default: false },
    createdDate: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
  },
  { timestamps: true }
);

// Pre-save hook to keep nonBillable in sync with !billable
timeEntrySchema.pre("save", function (next) {
  if (this.isModified("billable")) {
    this.nonBillable = !this.billable;
  } else if (this.isModified("nonBillable")) {
    this.billable = !this.nonBillable;
  }
  next();
});

export default mongoose.model("TimeEntry", timeEntrySchema);
