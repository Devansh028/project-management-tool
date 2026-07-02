import {
  createDependencyService,
  getAllDependenciesService,
  getDependencyByIdService,
  updateDependencyService,
  deleteDependencyService,
} from "../services/dependencyService.js";

export const createDependency = async (req, res, next) => {
  try {
    const dep = await createDependencyService(req.body);
    res.status(201).json(dep);
  } catch (err) {
    next(err);
  }
};

export const getAllDependencies = async (req, res, next) => {
  try {
    const deps = await getAllDependenciesService(req.query);
    res.status(200).json(deps);
  } catch (err) {
    next(err);
  }
};

export const getDependencyById = async (req, res, next) => {
  try {
    const dep = await getDependencyByIdService(req.params.id);
    res.status(200).json(dep);
  } catch (err) {
    next(err);
  }
};

export const updateDependency = async (req, res, next) => {
  try {
    const dep = await updateDependencyService(req.params.id, req.body);
    res.status(200).json(dep);
  } catch (err) {
    next(err);
  }
};

export const deleteDependency = async (req, res, next) => {
  try {
    await deleteDependencyService(req.params.id);
    res.status(200).json({ message: "Dependency deleted successfully", id: req.params.id });
  } catch (err) {
    next(err);
  }
};
