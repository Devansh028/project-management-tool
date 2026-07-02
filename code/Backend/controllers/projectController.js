import {
  createProjectService,
  getAllProjectsService,
  getProjectByIdService,
  updateProjectService,
  deleteProjectService,
  archiveProjectService,
  restoreProjectService,
  duplicateProjectService,
} from "../services/projectService.js";

export const createProject = async (req, res, next) => {
  try {
    const project = await createProjectService(req.body);
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
};

export const getAllProjects = async (req, res, next) => {
  try {
    const projects = await getAllProjectsService(req.query);
    res.status(200).json(projects);
  } catch (err) {
    next(err);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const project = await getProjectByIdService(req.params.id);
    res.status(200).json(project);
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const project = await updateProjectService(req.params.id, req.body);
    res.status(200).json(project);
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    await deleteProjectService(req.params.id);
    res.status(200).json({ message: "Project deleted successfully", id: req.params.id });
  } catch (err) {
    next(err);
  }
};

export const archiveProject = async (req, res, next) => {
  try {
    const project = await archiveProjectService(req.params.id);
    res.status(200).json({ message: "Project archived successfully", project });
  } catch (err) {
    next(err);
  }
};

export const restoreProject = async (req, res, next) => {
  try {
    const project = await restoreProjectService(req.params.id);
    res.status(200).json({ message: "Project restored successfully", project });
  } catch (err) {
    next(err);
  }
};

export const duplicateProject = async (req, res, next) => {
  try {
    const project = await duplicateProjectService(req.params.id);
    res.status(201).json({ message: "Project duplicated successfully", project });
  } catch (err) {
    next(err);
  }
};
