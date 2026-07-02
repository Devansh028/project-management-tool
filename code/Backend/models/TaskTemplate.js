import mongoose from "mongoose";

const taskTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
    },
    defaultPriority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    defaultStatus: {
      type: String,
      default: "todo",
    },
    defaultEstimatedHours: {
      type: Number,
      default: 4,
    },
    labels: [
      {
        name: { type: String, required: true },
        color: { type: String, default: "#3b82f6" },
      },
    ],
    checklists: [
      {
        title: { type: String, required: true },
        items: [{ text: { type: String, required: true } }],
      },
    ],
    customFields: [
      {
        name: { type: String, required: true },
        fieldType: { type: String, default: "text" }, // 'text', 'number', 'dropdown', 'date', 'checkbox', 'user', 'color', 'url'
        value: { type: mongoose.Schema.Types.Mixed },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const TaskTemplate = mongoose.model("TaskTemplate", taskTemplateSchema);
export default TaskTemplate;
