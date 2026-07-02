import * as workloadService from "../services/workloadService.js";

export const getDashboard = async (req, res, next) => {
  try {
    const data = await workloadService.getWorkloadDashboard(req.query);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};

export const getEmployeeProfile = async (req, res, next) => {
  try {
    const profile = await workloadService.getEmployeeProfile(req.params.userId);
    res.status(200).json(profile);
  } catch (err) {
    next(err);
  }
};

export const reassignTask = async (req, res, next) => {
  try {
    const managerId = req.user?.id || req.body.managerId;
    const task = await workloadService.reassignTask({ ...req.body, managerId });
    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const transferOwnership = async (req, res, next) => {
  try {
    const proj = await workloadService.transferOwnership(req.body);
    res.status(200).json(proj);
  } catch (err) {
    next(err);
  }
};
