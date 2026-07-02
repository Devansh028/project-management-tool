import TimelineDependency from "../models/TimelineDependency.js";
import Task from "../models/Task.js";

// Helper function for cycle detection using BFS / DFS
const wouldCreateCycle = async (predecessorId, successorId) => {
  if (predecessorId.toString() === successorId.toString()) return true;

  const allDependencies = await TimelineDependency.find();
  const adj = {};
  allDependencies.forEach((dep) => {
    const from = dep.predecessorId.toString();
    const to = dep.successorId.toString();
    if (!adj[from]) adj[from] = [];
    adj[from].push(to);
  });

  // Check if there is already a path from successorId to predecessorId
  const visited = new Set();
  const queue = [successorId.toString()];
  visited.add(successorId.toString());

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === predecessorId.toString()) return true;

    const neighbors = adj[current] || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return false;
};

export const createDependencyService = async (depData) => {
  const { predecessorId, successorId } = depData;

  const predecessor = await Task.findById(predecessorId);
  const successor = await Task.findById(successorId);
  if (!predecessor || !successor) throw new Error("Predecessor or successor task not found");

  if (await wouldCreateCycle(predecessorId, successorId)) {
    throw new Error("Cannot create dependency: Circular dependency cycle detected");
  }

  const dependency = await TimelineDependency.create(depData);
  return await TimelineDependency.findById(dependency._id)
    .populate("predecessorId", "title dueDate status")
    .populate("successorId", "title dueDate status");
};

export const getAllDependenciesService = async (query = {}) => {
  const filter = {};
  if (query.projectId) filter.projectId = query.projectId;
  if (query.workspaceId) filter.workspaceId = query.workspaceId;
  if (query.taskId) {
    filter.$or = [{ predecessorId: query.taskId }, { successorId: query.taskId }];
  }

  const dependencies = await TimelineDependency.find(filter)
    .populate("predecessorId", "title dueDate status position")
    .populate("successorId", "title dueDate status position")
    .sort({ createdAt: -1 });
  return dependencies;
};

export const getDependencyByIdService = async (id) => {
  const dependency = await TimelineDependency.findById(id)
    .populate("predecessorId", "title dueDate status")
    .populate("successorId", "title dueDate status");
  if (!dependency) throw new Error("Dependency not found");
  return dependency;
};

export const updateDependencyService = async (id, updateData) => {
  const dependency = await TimelineDependency.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
    .populate("predecessorId", "title dueDate status")
    .populate("successorId", "title dueDate status");
  if (!dependency) throw new Error("Dependency not found");
  return dependency;
};

export const deleteDependencyService = async (id) => {
  const dependency = await TimelineDependency.findByIdAndDelete(id);
  if (!dependency) throw new Error("Dependency not found");
  return dependency;
};
