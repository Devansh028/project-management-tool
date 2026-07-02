import Milestone from "../models/Milestone.js";
import Task from "../models/Task.js";

export const createMilestoneService = async (milestoneData) => {
  const milestone = await Milestone.create(milestoneData);
  return milestone;
};

export const getAllMilestonesService = async (query = {}) => {
  const filter = {};
  if (query.projectId) filter.projectId = query.projectId;
  if (query.workspaceId) filter.workspaceId = query.workspaceId;
  if (query.status) filter.status = query.status;
  if (query.assignedTo) filter.assignedTo = query.assignedTo;

  const milestones = await Milestone.find(filter)
    .populate("projectId", "title status color")
    .populate("assignedTo", "name email avatar")
    .populate("tasks", "title status progress dueDate")
    .sort({ dueDate: 1, position: 1 });
  return milestones;
};

export const getMilestoneByIdService = async (id) => {
  const milestone = await Milestone.findById(id)
    .populate("projectId", "title status color")
    .populate("assignedTo", "name email avatar")
    .populate("tasks", "title status progress dueDate priority");
  if (!milestone) throw new Error("Milestone not found");
  return milestone;
};

export const updateMilestoneService = async (id, updateData) => {
  const milestone = await Milestone.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
    .populate("projectId", "title status color")
    .populate("assignedTo", "name email avatar");
  if (!milestone) throw new Error("Milestone not found");
  return milestone;
};

export const deleteMilestoneService = async (id) => {
  const milestone = await Milestone.findByIdAndDelete(id);
  if (!milestone) throw new Error("Milestone not found");
  return milestone;
};

export const addTaskToMilestoneService = async (milestoneId, taskId) => {
  const milestone = await Milestone.findById(milestoneId);
  if (!milestone) throw new Error("Milestone not found");

  if (!milestone.tasks.includes(taskId)) {
    milestone.tasks.push(taskId);
    await milestone.save();
  }
  return await getMilestoneByIdService(milestoneId);
};
