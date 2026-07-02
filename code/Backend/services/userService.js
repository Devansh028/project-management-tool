import User from "../models/User.js";
import bcrypt from "bcrypt";

export const getAllUsersService = async (query = {}) => {
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.department) filter.department = query.department;
  
  const users = await User.find(filter).select("-password").sort({ name: 1 });
  return users;
};

export const getUserByIdService = async (id) => {
  const user = await User.findById(id).select("-password");
  if (!user) throw new Error("User not found");
  return user;
};

export const updateProfileService = async (id, updateData) => {
  // Prevent direct password update via profile service
  delete updateData.password;
  delete updateData.role;

  const user = await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).select("-password");
  if (!user) throw new Error("User not found");
  return user;
};

export const updateAvatarService = async (id, avatarUrl) => {
  const user = await User.findByIdAndUpdate(id, { avatar: avatarUrl }, { new: true }).select("-password");
  if (!user) throw new Error("User not found");
  return user;
};

export const deleteAvatarService = async (id) => {
  const user = await User.findByIdAndUpdate(id, { avatar: "" }, { new: true }).select("-password");
  if (!user) throw new Error("User not found");
  return user;
};

export const updatePasswordService = async (id, oldPassword, newPassword) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");

  const valid = await bcrypt.compare(oldPassword, user.password);
  if (!valid) throw new Error("Current password is incorrect");

  const hashed = await bcrypt.hash(newPassword, 10);
  user.password = hashed;
  await user.save();

  return { message: "Password updated successfully" };
};

export const deleteUserService = async (id) => {
  const user = await User.findByIdAndDelete(id);
  if (!user) throw new Error("User not found");
  return user;
};
