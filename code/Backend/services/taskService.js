import Task from "../models/Task.js";

export const createTaskService = async (taskData) => {
  const task = await Task.create(taskData);
  return task;
};

export const getTaskByIdService = async (taskId) => {
  const task = await Task.findById(taskId).populate("assignees", "name email avatar").populate("projectId", "title status");
  if (!task) throw new Error("Task not found");
  return task;
};

export const getTasksByUserIdService = async (userId) => {
  const tasks = await Task.find({ $or: [{ userId }, { assignees: userId }] }).sort({ position: 1, createdAt: -1 });
  return tasks;
};

export const getAllTasksService = async (query = {}) => {
  const filter = {};
  if (query.projectId) filter.projectId = query.projectId;
  if (query.boardId) filter.boardId = query.boardId;
  if (query.columnId) filter.columnId = query.columnId;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.assigneduser) filter.assigneduser = query.assigneduser;
  if (query.userId) filter.$or = [{ userId: query.userId }, { assignees: query.userId }];

  const tasks = await Task.find(filter).sort({ position: 1, createdAt: -1 });
  return tasks;
};

export const updateTaskService = async (taskId, updateData) => {
  const updatedTask = await Task.findByIdAndUpdate(taskId, updateData, { new: true, runValidators: true });
  if (!updatedTask) throw new Error("Task not found");
  return updatedTask;
};

export const updateTaskStatusService = async (taskId, status) => {
  const task = await Task.findById(taskId);
  if (!task) throw new Error("Task not found");
  task.status = status;
  await task.save();
  return task;
};

export const assignTaskService = async (taskId, assignees) => {
  const task = await Task.findByIdAndUpdate(taskId, { $set: { assignees } }, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const reassignTaskService = async (taskId, assigneduser, assignees = []) => {
  const task = await Task.findByIdAndUpdate(taskId, { $set: { assigneduser, assignees } }, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const updateTaskPriorityService = async (taskId, priority) => {
  const task = await Task.findByIdAndUpdate(taskId, { priority }, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const updateTaskLabelsService = async (taskId, labels) => {
  const task = await Task.findByIdAndUpdate(taskId, { labels }, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const updateTaskDueDateService = async (taskId, dueDate, dateStr) => {
  const updatePayload = {};
  if (dueDate !== undefined) updatePayload.dueDate = dueDate;
  if (dateStr !== undefined) updatePayload.date = dateStr;
  const task = await Task.findByIdAndUpdate(taskId, updatePayload, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const updateTaskChecklistService = async (taskId, checklist) => {
  const task = await Task.findByIdAndUpdate(taskId, { checklist }, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};

export const updateSubtaskAssignmentService = async (taskId, subtaskIndex, userId) => {
  const task = await Task.findById(taskId);
  if (!task) throw new Error("Task not found");
  const subtask = task.subtasks[subtaskIndex];
  if (!subtask) throw new Error("Subtask not found");
  subtask.assignedTo = userId;
  await task.save();
  return task;
};

export const deleteTaskService = async (taskId) => {
  const task = await Task.findByIdAndDelete(taskId);
  if (!task) throw new Error("Task not found");
  return task;
};

export const bulkUpdateTasksService = async (updates) => {
  if (!updates || !updates.length) return [];
  
  const bulkOps = updates.map((update) => {
    const updateFields = {};
    if (update.status) updateFields.status = update.status;
    if (update.position !== undefined) updateFields.position = update.position;
    if (update.columnId) updateFields.columnId = update.columnId;

    return {
      updateOne: {
        filter: { _id: update._id },
        update: { $set: updateFields },
      },
    };
  });

  const result = await Task.bulkWrite(bulkOps);
  return result;
};
