import express from "express";
import {
  createMilestone,
  getAllMilestones,
  getMilestoneById,
  updateMilestone,
  deleteMilestone,
  addTaskToMilestone,
} from "../controllers/milestoneController.js";

const router = express.Router();

router.post("/milestones", createMilestone);
router.post("/", createMilestone);
router.get("/milestones", getAllMilestones);
router.get("/", getAllMilestones);
router.get("/milestones/:id", getMilestoneById);
router.get("/:id", getMilestoneById);
router.put("/milestones/:id", updateMilestone);
router.put("/:id", updateMilestone);
router.delete("/milestones/:id", deleteMilestone);
router.delete("/:id", deleteMilestone);
router.post("/milestones/:id/tasks", addTaskToMilestone);

export default router;
