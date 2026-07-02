import { registerUserService, loginUserService, registerAdminService } from "../services/authService.js";
import {
  getAllUsersService,
  getUserByIdService,
  updateProfileService,
  updateAvatarService,
  deleteAvatarService,
  updatePasswordService,
  deleteUserService,
} from "../services/userService.js";

export const registerUser = async (req, res, next) => {
  try {
    const user = await registerUserService(req.body);
    res.status(201).json({ status: "success", message: "User account created", data: user });
  } catch (err) {
    next(err);
  }
};

export const registerAdmin = async (req, res, next) => {
  try {
    const admin = await registerAdminService(req.body);
    res.status(201).json({ status: "success", message: "Admin account created", data: admin });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { token, user } = await loginUserService(req.body);
    res.status(200).json({ status: "success", token, user });
  } catch (err) {
    res.json({ status: "fail", message: "Invalid credentials" }); // maintaining frontend compatibility
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await getAllUsersService(req.query);
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await getUserByIdService(req.params.id);
    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await updateProfileService(req.params.id, req.body);
    res.status(200).json({ status: "success", message: "Profile updated successfully", user });
  } catch (err) {
    next(err);
  }
};

export const updateAvatar = async (req, res, next) => {
  try {
    const avatarUrl = req.body.avatarUrl || req.body.avatar;
    const user = await updateAvatarService(req.params.id, avatarUrl);
    res.status(200).json({ status: "success", message: "Avatar updated successfully", user });
  } catch (err) {
    next(err);
  }
};

export const deleteAvatar = async (req, res, next) => {
  try {
    const user = await deleteAvatarService(req.params.id);
    res.status(200).json({ status: "success", message: "Avatar removed successfully", user });
  } catch (err) {
    next(err);
  }
};

export const updatePassword = async (req, res, next) => {
  try {
    const oldPassword = req.body.oldPassword || req.body.currentPassword;
    const { newPassword } = req.body;
    const result = await updatePasswordService(req.params.id, oldPassword, newPassword);
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ status: "fail", message: err.message });
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await getUserByIdService(req.user.id);
    res.status(200).json({ status: "success", user, data: user });
  } catch (err) {
    next(err);
  }
};

export const updateDetails = async (req, res, next) => {
  try {
    const user = await updateProfileService(req.user.id, req.body);
    res.status(200).json({ status: "success", message: "Profile updated successfully", user, data: user });
  } catch (err) {
    next(err);
  }
};

export const updatePasswordAuth = async (req, res, next) => {
  try {
    const oldPassword = req.body.oldPassword || req.body.currentPassword;
    const { newPassword } = req.body;
    const result = await updatePasswordService(req.user.id, oldPassword, newPassword);
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ status: "fail", message: err.message });
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    await deleteUserService(req.params.id);
    res.status(200).json("Deleted");
  } catch (err) {
    next(err);
  }
};
