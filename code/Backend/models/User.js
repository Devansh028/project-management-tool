import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["user", "admin", "lead", "member"],
      default: "user",
    },
    avatar: { type: String, default: "" },
    phone: { type: String, default: "" },
    department: { type: String, default: "" },
    jobTitle: { type: String, default: "" },
    bio: { type: String, default: "" },
    username: { type: String, default: "" },
    location: { type: String, default: "" },
    timezone: { type: String, default: "" },
    website: { type: String, default: "" },
    github: { type: String, default: "" },
    linkedin: { type: String, default: "" },
    preferencesId: { type: mongoose.Schema.Types.ObjectId, ref: "UserPreference" },
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
