import Project from "../models/Project.js";

export const createProjectService = async (projectData) => {
  const project = await Project.create(projectData);
  return project;
};

export const getAllProjectsService = async (query = {}) => {
  const filter = {};
  if (query.isArchived !== undefined) {
    filter.isArchived = query.isArchived === "true" || query.isArchived === true;
  } else {
    filter.isArchived = false; // By default only show active projects
  }
  if (query.userId) filter.userId = query.userId;
  if (query.workspaceId) filter.workspaceId = query.workspaceId;
  if (query.status) filter.status = query.status;

  const projects = await Project.find(filter).sort({ createdAt: -1 });
  return projects;
};

export const getProjectByIdService = async (id) => {
  const project = await Project.findById(id);
  if (!project) throw new Error("Project not found");
  return project;
};

export const updateProjectService = async (id, updateData) => {
  const project = await Project.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  if (!project) throw new Error("Project not found");
  return project;
};

export const deleteProjectService = async (id) => {
  const project = await Project.findByIdAndDelete(id);
  if (!project) throw new Error("Project not found");
  return project;
};

export const archiveProjectService = async (id) => {
  const project = await Project.findByIdAndUpdate(id, { isArchived: true, status: "archived" }, { new: true });
  if (!project) throw new Error("Project not found");
  return project;
};

export const restoreProjectService = async (id) => {
  const project = await Project.findByIdAndUpdate(id, { isArchived: false, status: "in progress" }, { new: true });
  if (!project) throw new Error("Project not found");
  return project;
};

export const duplicateProjectService = async (id) => {
  const original = await Project.findById(id);
  if (!original) throw new Error("Project not found");

  const duplicateData = original.toObject();
  delete duplicateData._id;
  delete duplicateData.createdAt;
  delete duplicateData.updatedAt;
  delete duplicateData.__v;
  duplicateData.title = `${original.title} (Copy)`;
  duplicateData.isArchived = false;
  duplicateData.status = "todo";

  const duplicate = await Project.create(duplicateData);
  return duplicate;
};
