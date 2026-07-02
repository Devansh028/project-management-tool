import mongoose from "mongoose";

const workSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    loginTime: { type: Date, required: true, default: Date.now },
    logoutTime: { type: Date },
    activeDuration: { type: Number, default: 0 }, // In minutes
    idleDuration: { type: Number, default: 0 }, // In minutes
    ipAddress: { type: String, default: "" },
    deviceInfo: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("WorkSession", workSessionSchema);
