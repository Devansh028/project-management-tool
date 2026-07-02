import express from "express";
import {
  registerUser,
  registerAdmin,
  login,
  getAllUsers,
  getUserById,
  updateProfile,
  updateAvatar,
  deleteAvatar,
  updatePassword,
  deleteUser,
  getMe,
  updateDetails,
  updatePasswordAuth,
} from "../controllers/userController.js";
import { loginAdmin } from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Auth Endpoints
router.post("/register", registerUser);
router.post("/aregister", registerAdmin);
router.post("/login", login);
router.post("/alogin", loginAdmin);

// Auth profile endpoints (frontend compatibility)
router.get("/auth/me", protect, getMe);
router.put("/auth/updatedetails", protect, updateDetails);
router.put("/auth/updatepassword", protect, updatePasswordAuth);

// Standard Enterprise User & Profile Endpoints
router.get("/users", protect, getAllUsers);
router.get("/users/:id", protect, getUserById);
router.get("/user/:id", getUserById); // Legacy alias
router.put("/users/:id/profile", protect, updateProfile);
router.put("/users/:id/avatar", protect, updateAvatar);
router.delete("/users/:id/avatar", protect, deleteAvatar);
router.put("/users/:id/password", protect, updatePassword);
router.delete("/users/:id", protect, adminOnly, deleteUser);

// Legacy Backward Compatibility Aliases for Frontend
router.put("/user/edit/:id", protect, updateProfile);

export default router;
