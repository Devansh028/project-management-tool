import TaskTemplate from "../models/TaskTemplate.js";
import Checklist from "../models/Checklist.js";
import Label from "../models/Label.js";
import TaskDependency from "../models/TaskDependency.js";
import TaskHistory from "../models/TaskHistory.js";
import Task from "../models/Task.js";
import { logTaskActivity } from "../services/automationService.js";
import { emitToRoom } from "../services/socketService.js";

// --- TEMPLATES ---
export const getTemplates = async (req, res) => {
  try {
    const { projectId } = req.query;
    const query = projectId ? { $or: [{ projectId }, { projectId: { $exists: false } }] } : {};
    const templates = await TaskTemplate.find(query).sort({ createdAt: -1 });
    res.status(200).json(templates);
  } catch (err) {
    console.error("getTemplates error:", err);
    res.status(500).json({ message: "Failed to fetch task templates" });
  }
};

export const createTemplate = async (req, res) => {
  try {
    const template = await TaskTemplate.create(req.body);
    res.status(201).json(template);
  } catch (err) {
    console.error("createTemplate error:", err);
    res.status(500).json({ message: "Failed to create task template" });
  }
};

export const deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    await TaskTemplate.findByIdAndDelete(id);
    res.status(200).json({ message: "Template deleted" });
  } catch (err) {
    console.error("deleteTemplate error:", err);
    res.status(500).json({ message: "Failed to delete template" });
  }
};

// --- CHECKLISTS ---
export const getChecklistByTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    let checklist = await Checklist.findOne({ taskId }).populate("items.assigneeId", "name email");
    if (!checklist) {
      checklist = { taskId, title: "Checklist", items: [], progressPercentage: 0 };
    }
    res.status(200).json(checklist);
  } catch (err) {
    console.error("getChecklistByTask error:", err);
    res.status(500).json({ message: "Failed to fetch checklist" });
  }
};

export const saveChecklist = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title = "Checklist", items = [] } = req.body;
    const userId = req.user?.id || req.user?._id || req.body.userId;

    let checklist = await Checklist.findOne({ taskId });
    if (checklist) {
      checklist.title = title;
      checklist.items = items;
      await checklist.save();
    } else {
      checklist = await Checklist.create({ taskId, title, items });
    }

    // Sync simple checklist format back to Task schema for legacy compatibility
    const legacyItems = items.map((i) => ({
      text: i.text,
      isCompleted: i.completed || false,
    }));
    await Task.findByIdAndUpdate(taskId, { checklist: legacyItems });

    await logTaskActivity({
      taskId,
      userId,
      action: "checklist_updated",
      details: `Updated checklist "${title}" (${checklist.progressPercentage}% complete)`,
    });

    res.status(200).json(checklist);
  } catch (err) {
    console.error("saveChecklist error:", err);
    res.status(500).json({ message: "Failed to save checklist" });
  }
};

// --- LABELS ---
export const getLabels = async (req, res) => {
  try {
    const labels = await Label.find().sort({ name: 1 });
    res.status(200).json(labels);
  } catch (err) {
    console.error("getLabels error:", err);
    res.status(500).json({ message: "Failed to fetch labels" });
  }
};

export const createLabel = async (req, res) => {
  try {
    const { name, color = "#3b82f6", projectId, parentLabelId } = req.body;
    const label = await Label.create({ name, color, projectId, parentLabelId });
    res.status(201).json(label);
  } catch (err) {
    console.error("createLabel error:", err);
    res.status(500).json({ message: "Failed to create label" });
  }
};

// --- DEPENDENCIES ---
export const getDependenciesByTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const deps = await TaskDependency.find({
      $or: [{ sourceTaskId: taskId }, { targetTaskId: taskId }],
    })
      .populate("sourceTaskId", "title status priority")
      .populate("targetTaskId", "title status priority");
    res.status(200).json(deps);
  } catch (err) {
    console.error("getDependenciesByTask error:", err);
    res.status(500).json({ message: "Failed to fetch task dependencies" });
  }
};

export const addDependency = async (req, res) => {
  try {
    const { sourceTaskId, targetTaskId, type = "blocking" } = req.body;
    const userId = req.user?.id || req.user?._id || req.body.userId;

    if (!sourceTaskId || !targetTaskId) {
      return res.status(400).json({ message: "sourceTaskId and targetTaskId are required" });
    }

    const dep = await TaskDependency.create({ sourceTaskId, targetTaskId, type });
    const populated = await TaskDependency.findById(dep._id)
      .populate("sourceTaskId", "title status priority")
      .populate("targetTaskId", "title status priority");

    await logTaskActivity({
      taskId: targetTaskId,
      userId,
      action: "dependency_added",
      details: `Added ${type} dependency with task "${populated.sourceTaskId?.title || sourceTaskId}"`,
    });

    res.status(201).json(populated);
  } catch (err) {
    console.error("addDependency error:", err);
    res.status(500).json({ message: "Failed to add dependency" });
  }
};

export const removeDependency = async (req, res) => {
  try {
    const { id } = req.params;
    await TaskDependency.findByIdAndDelete(id);
    res.status(200).json({ message: "Dependency removed" });
  } catch (err) {
    console.error("removeDependency error:", err);
    res.status(500).json({ message: "Failed to remove dependency" });
  }
};

// --- TASK HISTORY ---
export const getTaskHistory = async (req, res) => {
  try {
    const { taskId } = req.params;
    const history = await TaskHistory.find({ taskId })
      .populate("userId", "name email avatar")
      .sort({ timestamp: -1 });
    res.status(200).json(history);
  } catch (err) {
    console.error("getTaskHistory error:", err);
    res.status(500).json({ message: "Failed to fetch task history" });
  }
};

// --- RECURRING & SWIMLANE UPGRADES ---
export const updateTaskAdvanced = async (req, res) => {
  try {
    const { taskId } = req.params;
    const updates = req.body;
    const userId = req.user?.id || req.user?._id || req.body.userId;

    const task = await Task.findByIdAndUpdate(taskId, updates, { new: true });
    if (!task) return res.status(404).json({ message: "Task not found" });

    await logTaskActivity({
      taskId,
      userId,
      action: "updated",
      details: `Updated task advanced attributes (Swimlane: ${task.swimlane}, Recurring: ${task.recurringInterval})`,
    });

    emitToRoom(`board_${task.boardId}`, "card_updated", task);
    res.status(200).json(task);
  } catch (err) {
    console.error("updateTaskAdvanced error:", err);
    res.status(500).json({ message: "Failed to update task advanced attributes" });
  }
};
