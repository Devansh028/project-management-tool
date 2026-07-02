import {
  createTaskService,
  getTaskByIdService,
  getTasksByUserIdService,
  deleteTaskService,
  updateSubtaskAssignmentService,
  getAllTasksService,
  updateTaskStatusService,
  updateTaskService,
  bulkUpdateTasksService,
  assignTaskService,
  reassignTaskService,
  updateTaskPriorityService,
  updateTaskLabelsService,
  updateTaskDueDateService,
  updateTaskChecklistService,
} from "../services/taskService.js";

export const createTask = async (req, res, next) => {
  try {
    const task = await createTaskService(req.body);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

export const getTaskById = async (req, res, next) => {
  try {
    const task = await getTaskByIdService(req.params.id);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const tasks = await getTasksByUserIdService(req.params.userId);
    res.status(200).json(tasks);
  } catch (err) {
    next(err);
  }
};

export const getAllTasks = async (req, res, next) => {
  try {
    const tasks = await getAllTasksService(req.query);
    res.status(200).json(tasks);
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const taskId = req.params.id || req.params.taskId;
    const updatedTask = await updateTaskService(taskId, req.body);
    res.status(200).json(updatedTask);
  } catch (err) {
    next(err);
  }
};

export const updateTaskStatus = async (req, res, next) => {
  try {
    const taskId = req.params.taskId || req.params.id;
    const { status } = req.body;
    const task = await updateTaskStatusService(taskId, status);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const assignTask = async (req, res, next) => {
  try {
    const { assignees } = req.body;
    const task = await assignTaskService(req.params.id, assignees);
    res.status(200).json({ message: "Task assigned successfully", task });
  } catch (err) {
    next(err);
  }
};

export const reassignTask = async (req, res, next) => {
  try {
    const { assigneduser, assignees } = req.body;
    const task = await reassignTaskService(req.params.id, assigneduser, assignees);
    res.status(200).json({ message: "Task reassigned successfully", task });
  } catch (err) {
    next(err);
  }
};

export const updateTaskPriority = async (req, res, next) => {
  try {
    const { priority } = req.body;
    const task = await updateTaskPriorityService(req.params.id, priority);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const updateTaskLabels = async (req, res, next) => {
  try {
    const { labels } = req.body;
    const task = await updateTaskLabelsService(req.params.id, labels);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const updateTaskDueDate = async (req, res, next) => {
  try {
    const { dueDate, date } = req.body;
    const task = await updateTaskDueDateService(req.params.id, dueDate, date);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const updateTaskChecklist = async (req, res, next) => {
  try {
    const { checklist } = req.body;
    const task = await updateTaskChecklistService(req.params.id, checklist);
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const updateSubtaskAssignment = async (req, res, next) => {
  try {
    const { taskId, subtaskIndex } = req.params;
    const { userId } = req.body;
    const result = await updateSubtaskAssignmentService(taskId, subtaskIndex, userId);
    res.status(200).json({ message: "Subtask assigned successfully", task: result });
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const id = req.params.id || req.params.taskId;
    await deleteTaskService(id);
    res.status(200).json({ message: "Task deleted successfully", id });
  } catch (err) {
    next(err);
  }
};

export const bulkUpdateTasks = async (req, res, next) => {
  try {
    const { updates } = req.body;
    const result = await bulkUpdateTasksService(updates);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
