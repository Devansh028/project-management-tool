import express from "express";
import { getTimeline, updateTaskSchedule } from "../controllers/ganttController.js";

const router = express.Router();

router.get("/timeline", getTimeline);
router.get("/", getTimeline);
router.put("/task/:taskId/schedule", updateTaskSchedule);

export default router;
