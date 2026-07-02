import mongoose from "mongoose";

const timesheetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    periodType: {
      type: String,
      enum: ["daily", "weekly", "monthly", "custom"],
      default: "weekly",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalHours: { type: Number, default: 0 },
    billableHours: { type: Number, default: 0 },
    nonBillableHours: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["draft", "submitted", "approved", "rejected"],
      default: "draft",
    },
    entries: [{ type: mongoose.Schema.Types.ObjectId, ref: "TimeEntry" }],
    submittedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    reviewNotes: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Timesheet", timesheetSchema);
