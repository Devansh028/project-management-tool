import mongoose from "mongoose";

const AdminSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
});

export default mongoose.model("Admin", AdminSchema);
