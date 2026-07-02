import express from "express";
import {
  createTeam,
  getAllTeams,
  getTeamById,
  updateTeam,
  deleteTeam,
  inviteMember,
  removeMember,
  assignLead,
} from "../controllers/teamController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/teams", protect, createTeam);
router.get("/teams", protect, getAllTeams);
router.get("/teams/:id", protect, getTeamById);
router.put("/teams/:id", protect, updateTeam);
router.delete("/teams/:id", protect, deleteTeam);
router.post("/teams/:id/invite", protect, inviteMember);
router.delete("/teams/:id/members/:userId", protect, removeMember);
router.put("/teams/:id/lead", protect, assignLead);

export default router;
