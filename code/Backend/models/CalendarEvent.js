import mongoose from "mongoose";

const calendarEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    eventType: {
      type: String,
      enum: [
        "Project Deadline",
        "Task Deadline",
        "Meeting",
        "Reminder",
        "Personal Event",
        "Holiday",
        "Milestone",
        "Sprint",
        "Company Event",
      ],
      default: "Meeting",
    },
    calendarType: {
      type: String,
      enum: ["My Calendar", "Team Calendar", "Company Calendar", "Project Calendar"],
      default: "My Calendar",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["confirmed", "tentative", "cancelled"],
      default: "confirmed",
    },
    color: { type: String, default: "#3b82f6" }, // Hex or Tailwind color token
    allDay: { type: Boolean, default: false },
    location: { type: String, default: "" },
    meetingLink: { type: String, default: "" },
    notes: { type: String, default: "" },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    assignedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    attachments: [
      {
        name: String,
        url: String,
        size: Number,
      },
    ],
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    creatorName: { type: String },
    isArchived: { type: Boolean, default: false },
    recurrence: {
      frequency: {
        type: String,
        enum: ["none", "daily", "weekly", "monthly", "yearly", "custom"],
        default: "none",
      },
      interval: { type: Number, default: 1 },
      until: { type: Date },
      daysOfWeek: [{ type: Number }], // 0=Sun, 1=Mon, etc. for weekly/custom
    },
    reminders: [
      {
        timeBefore: { type: Number, default: 15 }, // value e.g. 10, 30, 60, 1440
        unit: {
          type: String,
          enum: ["minutes", "hours", "days", "weeks"],
          default: "minutes",
        },
        type: {
          type: String,
          enum: ["browser", "email"],
          default: "browser",
        },
        isSent: { type: Boolean, default: false },
      },
    ],
    isHoliday: { type: Boolean, default: false },
    holidayType: {
      type: String,
      enum: ["National Holiday", "Company Holiday", "Personal Leave", "None"],
      default: "None",
    },
  },
  { timestamps: true }
);

export default mongoose.model("CalendarEvent", calendarEventSchema);
