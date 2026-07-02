import express from "express";
import {
  createProject,
  getAllProjects,
  getProjectById,
  updateProject,
  deleteProject,
  archiveProject,
  restoreProject,
  duplicateProject,
} from "../controllers/projectController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Standard Enterprise REST API Endpoints
router.post("/projects", createProject);
router.get("/projects", getAllProjects);
router.get("/projects/:id", getProjectById);
router.put("/projects/:id", updateProject);
router.patch("/projects/:id", updateProject);
router.delete("/projects/:id", deleteProject);
router.put("/projects/:id/archive", archiveProject);
router.put("/projects/:id/restore", restoreProject);
router.post("/projects/:id/duplicate", duplicateProject);

// Backward Compatibility Aliases for Legacy Frontend Code
router.post("/add-project", createProject);
router.post("/", createProject);
router.get("/", getAllProjects);

export default router;
