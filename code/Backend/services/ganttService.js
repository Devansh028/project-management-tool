import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Milestone from "../models/Milestone.js";
import TimelineDependency from "../models/TimelineDependency.js";

export const getTimelineService = async (query = {}) => {
  const projectFilter = { isArchived: false };
  if (query.projectId) projectFilter._id = query.projectId;
  if (query.workspaceId) projectFilter.workspaceId = query.workspaceId;

  const projects = await Project.find(projectFilter).sort({ startDate: 1, createdAt: 1 });
  const projectIds = projects.map((p) => p._id);

  const taskFilter = query.projectId ? { projectId: query.projectId } : { projectId: { $in: projectIds } };
  if (query.assignee) taskFilter.$or = [{ userId: query.assignee }, { assignees: query.assignee }];
  if (query.status) taskFilter.status = query.status;
  if (query.priority) taskFilter.priority = query.priority;

  const tasks = await Task.find(taskFilter)
    .populate("assignees", "name email avatar")
    .populate("projectId", "title color")
    .sort({ position: 1, createdAt: 1 });

  const milestoneFilter = query.projectId ? { projectId: query.projectId } : { projectId: { $in: projectIds } };
  const milestones = await Milestone.find(milestoneFilter).sort({ dueDate: 1 });

  const taskIds = tasks.map((t) => t._id.toString());
  const dependencies = await TimelineDependency.find({
    $or: [{ predecessorId: { $in: taskIds } }, { successorId: { $in: taskIds } }],
  });

  // Build dependency map
  const adj = {};
  const revAdj = {};
  taskIds.forEach((id) => {
    adj[id] = [];
    revAdj[id] = [];
  });

  dependencies.forEach((dep) => {
    const from = dep.predecessorId.toString();
    const to = dep.successorId.toString();
    if (adj[from] && adj[to]) {
      adj[from].push({ to, lag: dep.lagDays || 0, type: dep.type });
      revAdj[to].push({ from, lag: dep.lagDays || 0, type: dep.type });
    }
  });

  const now = new Date();
  const taskMap = {};

  // Initialize task metrics
  tasks.forEach((task) => {
    const id = task._id.toString();
    const start = task.createdAt || new Date();
    const end = task.dueDate ? new Date(task.dueDate) : new Date(start.getTime() + 3 * 24 * 60 * 60 * 1000); // default 3 days
    const durationDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));

    // Check if blocked by uncompleted predecessors
    const preds = revAdj[id] || [];
    const isBlocked = preds.some((p) => {
      const predTask = tasks.find((t) => t._id.toString() === p.from);
      return predTask && predTask.status !== "completed";
    });

    const isDelayed = end < now && task.status !== "completed";
    const isCompleted = task.status === "completed";
    const progress = isCompleted ? 100 : task.status === "inProgress" || task.status === "in progress" ? 50 : 0;

    taskMap[id] = {
      ...task.toObject(),
      durationDays,
      start: start.toISOString(),
      end: end.toISOString(),
      es: 0,
      ef: durationDays,
      ls: 0,
      lf: durationDays,
      slack: 0,
      isCritical: false,
      isBlocked,
      isDelayed,
      progress,
    };
  });

  // Forward pass for Early Start (ES) and Early Finish (EF)
  let changed = true;
  let iterations = 0;
  while (changed && iterations < tasks.length * 2) {
    changed = false;
    iterations++;
    taskIds.forEach((id) => {
      const t = taskMap[id];
      if (!t) return;
      const preds = revAdj[id] || [];
      let maxPredFinish = 0;
      preds.forEach((p) => {
        const predTask = taskMap[p.from];
        if (predTask) {
          maxPredFinish = Math.max(maxPredFinish, predTask.ef + p.lag);
        }
      });
      if (maxPredFinish > t.es) {
        t.es = maxPredFinish;
        t.ef = t.es + t.durationDays;
        changed = true;
      }
    });
  }

  // Find max finish time of all tasks
  let maxProjectFinish = 0;
  taskIds.forEach((id) => {
    if (taskMap[id] && taskMap[id].ef > maxProjectFinish) {
      maxProjectFinish = taskMap[id].ef;
    }
  });

  // Initialize Late Finish (LF) and Late Start (LS) to maxProjectFinish
  taskIds.forEach((id) => {
    if (taskMap[id]) {
      taskMap[id].lf = maxProjectFinish;
      taskMap[id].ls = maxProjectFinish - taskMap[id].durationDays;
    }
  });

  // Backward pass for Late Finish (LF) and Late Start (LS)
  changed = true;
  iterations = 0;
  while (changed && iterations < tasks.length * 2) {
    changed = false;
    iterations++;
    taskIds.forEach((id) => {
      const t = taskMap[id];
      if (!t) return;
      const succs = adj[id] || [];
      if (succs.length > 0) {
        let minSuccStart = maxProjectFinish;
        succs.forEach((s) => {
          const succTask = taskMap[s.to];
          if (succTask) {
            minSuccStart = Math.min(minSuccStart, succTask.ls - s.lag);
          }
        });
        if (minSuccStart < t.lf) {
          t.lf = minSuccStart;
          t.ls = t.lf - t.durationDays;
          changed = true;
        }
      }
    });
  }

  // Calculate Total Float (Slack) and flag Critical Path
  const enhancedTasks = taskIds.map((id) => {
    const t = taskMap[id];
    t.slack = Math.max(0, t.ls - t.es);
    if (t.slack === 0 && t.status !== "completed") {
      t.isCritical = true;
    }
    return t;
  });

  // Build hierarchical structure by project
  const hierarchicalProjects = projects.map((p) => {
    const projTasks = enhancedTasks.filter((t) => t.projectId?._id?.toString() === p._id.toString() || t.projectId === p._id.toString());
    const projMilestones = milestones.filter((m) => m.projectId?.toString() === p._id.toString());
    
    // Calculate project progress based on completed tasks
    const completedCount = projTasks.filter((t) => t.status === "completed").length;
    const progress = projTasks.length > 0 ? Math.round((completedCount / projTasks.length) * 100) : p.progress || 0;

    return {
      ...p.toObject(),
      progress,
      tasks: projTasks,
      milestones: projMilestones,
    };
  });

  return {
    projects: hierarchicalProjects,
    tasks: enhancedTasks,
    milestones,
    dependencies,
    metrics: {
      totalTasks: enhancedTasks.length,
      criticalTasks: enhancedTasks.filter((t) => t.isCritical).length,
      delayedTasks: enhancedTasks.filter((t) => t.isDelayed).length,
      blockedTasks: enhancedTasks.filter((t) => t.isBlocked).length,
    },
  };
};

export const updateTaskScheduleService = async (taskId, { startDate, dueDate }) => {
  const updatePayload = {};
  if (dueDate) {
    updatePayload.dueDate = new Date(dueDate);
    updatePayload.date = new Date(dueDate).toLocaleDateString("hi-IN");
  }
  if (startDate) {
    updatePayload.createdAt = new Date(startDate);
  }

  const task = await Task.findByIdAndUpdate(taskId, updatePayload, { new: true });
  if (!task) throw new Error("Task not found");
  return task;
};
