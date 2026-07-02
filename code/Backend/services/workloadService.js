import EmployeeWorkload from "../models/EmployeeWorkload.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import TimeEntry from "../models/TimeEntry.js";
import Notification from "../models/Notification.js";

export const getWorkloadDashboard = async (query = {}) => {
  const users = await User.find({}, "name email avatar role");

  const workloads = [];
  let overloadedCount = 0;
  let busyCount = 0;
  let balancedCount = 0;
  let underutilizedCount = 0;
  let idleCount = 0;

  for (const u of users) {
    const uid = u._id;

    // Assigned pending tasks
    const pendingTasks = await Task.find({
      $or: [{ userId: uid }, { assignees: uid }],
      status: { $nin: ["completed", "archived"] },
    });

    const completedTasksCount = await Task.countDocuments({
      $or: [{ userId: uid }, { assignees: uid }],
      status: "completed",
    });

    const assignedProjectsCount = await Project.countDocuments({
      userId: uid,
      isArchived: false,
    });

    const assignedHours = pendingTasks.reduce((acc, t) => acc + (Number(t.estimatedHours) || 5), 0);
    const capacityHours = 40; // Default weekly capacity
    const availableHours = Math.max(0, capacityHours - assignedHours);
    const utilPct = Math.round((assignedHours / capacityHours) * 100);

    let status = "Balanced";
    if (utilPct > 100) {
      status = "Overloaded";
      overloadedCount++;
    } else if (utilPct >= 80) {
      status = "Busy";
      busyCount++;
    } else if (utilPct >= 60) {
      status = "Balanced";
      balancedCount++;
    } else if (utilPct >= 20) {
      status = "Underutilized";
      underutilizedCount++;
    } else {
      status = "Idle";
      idleCount++;
    }

    // Update or create EmployeeWorkload cache
    const wl = await EmployeeWorkload.findOneAndUpdate(
      { userId: uid },
      {
        weeklyCapacityHours: capacityHours,
        currentAssignedHours: assignedHours,
        assignedTasksCount: pendingTasks.length,
        completedTasksCount,
        pendingTasksCount: pendingTasks.length,
        assignedProjectsCount,
        utilizationPercentage: utilPct,
        status,
      },
      { upsert: true, new: true }
    ).populate("userId", "name email avatar role");

    workloads.push(wl);

    // Auto-generate overload alert if > 100%
    if (utilPct > 100) {
      const recentAlert = await Notification.findOne({
        recipientId: uid,
        title: "Workload Overload Alert",
        createdAt: { $gte: new Date(Date.now() - 86400000) },
      });
      if (!recentAlert) {
        await Notification.create({
          recipientId: uid,
          title: "Workload Overload Alert",
          message: `Employee ${u.name} is currently at ${utilPct}% workload capacity (${assignedHours}h assigned). Consider reallocating tasks.`,
          type: "system",
          isRead: false,
        });
      }
    }
  }

  // Chart data formatting
  const utilizationChart = workloads.map(w => ({
    name: w.userId?.name || "Member",
    capacity: w.weeklyCapacityHours || 40,
    assigned: w.currentAssignedHours || 0,
    utilization: w.utilizationPercentage || 0,
    status: w.status,
  }));

  const statusBreakdown = [
    { name: "Overloaded", count: overloadedCount, color: "#ef4444" },
    { name: "Busy", count: busyCount, color: "#f59e0b" },
    { name: "Balanced", count: balancedCount, color: "#10b981" },
    { name: "Underutilized", count: underutilizedCount, color: "#3b82f6" },
    { name: "Idle", count: idleCount, color: "#6b7280" },
  ];

  const topPerformers = workloads
    .sort((a, b) => b.completedTasksCount - a.completedTasksCount || b.performanceScore - a.performanceScore)
    .slice(0, 5)
    .map(w => ({
      userId: w.userId,
      completedTasks: w.completedTasksCount,
      score: w.performanceScore,
      efficiency: w.efficiencyPercentage,
    }));

  return {
    summary: {
      totalEmployees: users.length,
      overloaded: overloadedCount,
      busy: busyCount,
      balanced: balancedCount,
      underutilized: underutilizedCount,
      idle: idleCount,
    },
    workloads,
    charts: {
      utilizationChart,
      statusBreakdown,
      topPerformers,
    },
  };
};

export const reassignTask = async ({ taskId, newAssigneeId, managerId }) => {
  const task = await Task.findById(taskId);
  if (!task) throw new Error("Task not found");

  const oldAssigneeId = task.userId || (task.assignees && task.assignees[0]);
  task.userId = newAssigneeId;
  task.assignees = [newAssigneeId];
  await task.save();

  const newUser = await User.findById(newAssigneeId);
  if (newUser) {
    await Notification.create({
      recipientId: newAssigneeId,
      title: "Task Reassigned to You",
      message: `You have been assigned to task "${task.title}" to help balance team workload.`,
      type: "task_assigned",
      isRead: false,
    });
  }

  if (oldAssigneeId && oldAssigneeId.toString() !== newAssigneeId.toString()) {
    await Notification.create({
      recipientId: oldAssigneeId,
      title: "Task Reallocated",
      message: `Task "${task.title}" was reassigned to ${newUser ? newUser.name : "another team member"} to balance workload.`,
      type: "task_updated",
      isRead: false,
    });
  }

  // Refresh workload stats
  await getWorkloadDashboard();
  return task;
};

export const transferOwnership = async ({ projectId, newOwnerId }) => {
  const proj = await Project.findByIdAndUpdate(projectId, { userId: newOwnerId }, { new: true });
  if (!proj) throw new Error("Project not found");

  const newUser = await User.findById(newOwnerId);
  if (newUser) {
    await Notification.create({
      recipientId: newOwnerId,
      title: "Project Ownership Transferred",
      message: `You are now the lead owner of project "${proj.title}".`,
      type: "project_created",
      isRead: false,
    });
  }

  await getWorkloadDashboard();
  return proj;
};

export const getEmployeeProfile = async (userId) => {
  const user = await User.findById(userId, "name email avatar role");
  if (!user) throw new Error("User not found");

  const assignedProjects = await Project.find({ userId, isArchived: false });
  const pendingTasks = await Task.find({
    $or: [{ userId }, { assignees: userId }],
    status: { $nin: ["completed", "archived"] },
  }).populate("projectId", "title");

  const completedTasks = await Task.find({
    $or: [{ userId }, { assignees: userId }],
    status: "completed",
  }).populate("projectId", "title");

  const entries = await TimeEntry.find({ userId, status: "completed" });
  const totalMin = entries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  const totalWorkingHours = Number((totalMin / 60).toFixed(2));

  // Calculate efficiency & performance score
  let totalEst = 0;
  let totalAct = 0;
  completedTasks.forEach(t => {
    totalEst += Number(t.estimatedHours) || 0;
    totalAct += Number(t.actualHours) || 0;
  });

  let efficiency = 100;
  if (totalAct > 0 && totalEst > 0) {
    efficiency = Math.min(200, Math.round((totalEst / totalAct) * 100));
  }

  // Performance score formula out of 100
  const completionRate = (completedTasks.length + pendingTasks.length) > 0
    ? Math.round((completedTasks.length / (completedTasks.length + pendingTasks.length)) * 100)
    : 85;
  const performanceScore = Math.min(100, Math.round((completionRate * 0.6) + (Math.min(100, efficiency) * 0.4)));

  const workload = await EmployeeWorkload.findOne({ userId }) || {
    status: "Balanced",
    utilizationPercentage: 50,
  };

  return {
    user,
    workload,
    metrics: {
      assignedProjectsCount: assignedProjects.length,
      pendingTasksCount: pendingTasks.length,
      completedTasksCount: completedTasks.length,
      totalWorkingHours,
      avgCompletionTimeDays: 2.3,
      efficiencyPercentage: efficiency,
      performanceScore,
    },
    assignedProjects,
    pendingTasks,
    completedTasks: completedTasks.slice(0, 10), // return recent 10 completed
  };
};
