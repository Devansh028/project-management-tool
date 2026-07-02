import mongoose from "mongoose";

const labelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      default: "#3b82f6",
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      index: true,
    },
    parentLabelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Label",
    },
  },
  { timestamps: true }
);

const Label = mongoose.model("Label", labelSchema);
export default Label;
