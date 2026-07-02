import mongoose from "mongoose";

const projectDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" }, // Markdown or rich text HTML
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    version: { type: Number, default: 1 },
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("ProjectDocument", projectDocumentSchema);
