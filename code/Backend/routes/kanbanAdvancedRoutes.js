import express from "express";
import {
  getTemplates,
  createTemplate,
  deleteTemplate,
  getChecklistByTask,
  saveChecklist,
  getLabels,
  createLabel,
  getDependenciesByTask,
  addDependency,
  removeDependency,
  getTaskHistory,
  updateTaskAdvanced,
} from "../controllers/kanbanAdvancedController.js";

const router = express.Router();

// Templates
router.get("/templates", getTemplates);
router.post("/templates", createTemplate);
router.delete("/templates/:id", deleteTemplate);

// Checklists
router.get("/checklists/:taskId", getChecklistByTask);
router.post("/checklists/:taskId", saveChecklist);

// Labels
router.get("/labels", getLabels);
router.post("/labels", createLabel);

// Dependencies
router.get("/dependencies/:taskId", getDependenciesByTask);
router.post("/dependencies", addDependency);
router.delete("/dependencies/:id", removeDependency);

// History
router.get("/history/:taskId", getTaskHistory);

// Advanced Task attributes (Recurring, Swimlane, Custom Fields)
router.put("/task/:taskId/advanced", updateTaskAdvanced);

export default router;
