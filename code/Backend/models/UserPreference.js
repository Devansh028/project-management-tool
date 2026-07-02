import mongoose from "mongoose";

const userPreferenceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    appearance: {
      theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
      fontSize: { type: String, enum: ["small", "medium", "large"], default: "medium" },
      compactMode: { type: Boolean, default: false },
    },
    language: { type: String, default: "en-US" },
    notifications: {
      emailAlerts: { type: Boolean, default: true },
      pushAlerts: { type: Boolean, default: true },
      taskReminders: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
    },
    privacy: {
      profileVisibility: { type: String, enum: ["public", "team", "private"], default: "team" },
      showOnlineStatus: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model("UserPreference", userPreferenceSchema);
