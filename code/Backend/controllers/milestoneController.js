import {
  createMilestoneService,
  getAllMilestonesService,
  getMilestoneByIdService,
  updateMilestoneService,
  deleteMilestoneService,
  addTaskToMilestoneService,
} from "../services/milestoneService.js";

export const createMilestone = async (req, res, next) => {
  try {
    const milestone = await createMilestoneService(req.body);
    res.status(201).json(milestone);
  } catch (err) {
    next(err);
  }
};

export const getAllMilestones = async (req, res, next) => {
  try {
    const milestones = await getAllMilestonesService(req.query);
    res.status(200).json(milestones);
  } catch (err) {
    next(err);
  }
};

export const getMilestoneById = async (req, res, next) => {
  try {
    const milestone = await getMilestoneByIdService(req.params.id);
    res.status(200).json(milestone);
  } catch (err) {
    next(err);
  }
};

export const updateMilestone = async (req, res, next) => {
  try {
    const milestone = await updateMilestoneService(req.params.id, req.body);
    res.status(200).json(milestone);
  } catch (err) {
    next(err);
  }
};

export const deleteMilestone = async (req, res, next) => {
  try {
    await deleteMilestoneService(req.params.id);
    res.status(200).json({ message: "Milestone deleted successfully", id: req.params.id });
  } catch (err) {
    next(err);
  }
};

export const addTaskToMilestone = async (req, res, next) => {
  try {
    const { taskId } = req.body;
    const milestone = await addTaskToMilestoneService(req.params.id, taskId);
    res.status(200).json(milestone);
  } catch (err) {
    next(err);
  }
};
