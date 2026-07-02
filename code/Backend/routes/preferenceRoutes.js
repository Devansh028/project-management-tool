import express from "express";
import {
  getUserPreferences,
  updateUserPreferences,
  getSettings,
  updateSetting,
} from "../controllers/preferenceController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/preferences", protect, getUserPreferences);
router.put("/preferences", protect, updateUserPreferences);
router.get("/settings", protect, getSettings);
router.put("/settings", protect, updateSetting);

export default router;
