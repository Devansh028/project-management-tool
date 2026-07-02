import mongoose from "mongoose";

const employeeWorkloadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
    weeklyCapacityHours: { type: Number, default: 40 },
    currentAssignedHours: { type: Number, default: 0 },
    assignedTasksCount: { type: Number, default: 0 },
    completedTasksCount: { type: Number, default: 0 },
    pendingTasksCount: { type: Number, default: 0 },
    assignedProjectsCount: { type: Number, default: 0 },
    utilizationPercentage: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Overloaded", "Busy", "Balanced", "Underutilized", "Idle"],
      default: "Balanced",
    },
    performanceScore: { type: Number, default: 85, min: 0, max: 100 },
    avgCompletionTimeDays: { type: Number, default: 2.5 },
    efficiencyPercentage: { type: Number, default: 100 },
  },
  { timestamps: true }
);

// Pre-save hook to automatically classify workload status
employeeWorkloadSchema.pre("save", function (next) {
  if (this.weeklyCapacityHours > 0) {
    this.utilizationPercentage = Math.round(
      (this.currentAssignedHours / this.weeklyCapacityHours) * 100
    );
  } else {
    this.utilizationPercentage = 0;
  }

  const util = this.utilizationPercentage;
  if (util > 100) {
    this.status = "Overloaded";
  } else if (util >= 80) {
    this.status = "Busy";
  } else if (util >= 60) {
    this.status = "Balanced";
  } else if (util >= 20) {
    this.status = "Underutilized";
  } else {
    this.status = "Idle";
  }

  next();
});

export default mongoose.model("EmployeeWorkload", employeeWorkloadSchema);
