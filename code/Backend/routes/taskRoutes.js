import express from "express";
import {
  createTask,
  getTasks,
  getTaskById,
  deleteTask,
  updateTask,
  updateTaskStatus,
  updateSubtaskAssignment,
  getAllTasks,
  bulkUpdateTasks,
  assignTask,
  reassignTask,
  updateTaskPriority,
  updateTaskLabels,
  updateTaskDueDate,
  updateTaskChecklist,
} from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Standard Enterprise REST API Endpoints
router.post("/tasks", createTask);
router.get("/tasks", getAllTasks);
router.get("/task/:id", getTaskById);
router.get("/tasks/detail/:id", getTaskById);
router.get("/tasks/:userId", getTasks); // Legacy route for user tasks
router.put("/tasks/bulk-update", bulkUpdateTasks);
router.put("/tasks/status/:taskId", updateTaskStatus);
router.put("/tasks/:taskId/subtasks/:subtaskIndex", updateSubtaskAssignment);

// Action Endpoints
router.put("/tasks/:id/assign", assignTask);
router.put("/tasks/:id/reassign", reassignTask);
router.put("/tasks/:id/priority", updateTaskPriority);
router.put("/tasks/:id/labels", updateTaskLabels);
router.put("/tasks/:id/duedate", updateTaskDueDate);
router.put("/tasks/:id/checklist", updateTaskChecklist);

// General Update and Delete
router.put("/tasks/:id", updateTask);
router.patch("/tasks/:id", updateTask);
router.delete("/tasks/:id", deleteTask);
router.delete("/:id", deleteTask);

// Legacy Backward Compatibility Aliases for Frontend
router.put("/tasks/edit/:id", updateTask);
router.put("/api/tasks/edit1/:id", updateTask);

export default router;
