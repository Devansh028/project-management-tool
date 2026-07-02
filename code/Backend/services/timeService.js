import TimeEntry from "../models/TimeEntry.js";
import Timesheet from "../models/Timesheet.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import Notification from "../models/Notification.js";

export const startTimer = async ({ userId, taskId, projectId, description, workCategory, billable }) => {
  // Automatically stop any existing running timer for this user
  const running = await TimeEntry.findOne({ userId, isRunning: true });
  if (running) {
    await stopTimer(running._id, userId);
  }

  // If taskId provided but no projectId, try to infer projectId from task
  let targetProjectId = projectId;
  if (taskId && !targetProjectId) {
    const task = await Task.findById(taskId);
    if (task && task.projectId) {
      targetProjectId = task.projectId;
    }
  }

  const entry = await TimeEntry.create({
    userId,
    taskId: taskId || null,
    projectId: targetProjectId || null,
    description: description || "",
    workCategory: workCategory || "Development",
    billable: billable !== undefined ? billable : true,
    startTime: new Date(),
    isRunning: true,
    status: "running",
  });

  if (taskId) {
    await Task.findByIdAndUpdate(taskId, { activeTimerId: entry._id });
  }

  return await TimeEntry.findById(entry._id).populate("taskId projectId userId", "title name email avatar");
};

export const pauseTimer = async (entryId, userId) => {
  const entry = await TimeEntry.findOne({ _id: entryId, userId });
  if (!entry) throw new Error("Time entry not found or unauthorized");

  if (entry.isRunning) {
    const now = new Date();
    const elapsedMinutes = Math.round((now - new Date(entry.startTime)) / 60000);
    entry.duration = (entry.duration || 0) + Math.max(0, elapsedMinutes);
    entry.isRunning = false;
    entry.status = "paused";
    await entry.save();
  }

  return await TimeEntry.findById(entry._id).populate("taskId projectId userId", "title name email avatar");
};

export const resumeTimer = async (entryId, userId) => {
  // Stop any other running timers first
  const running = await TimeEntry.findOne({ userId, isRunning: true, _id: { $ne: entryId } });
  if (running) {
    await stopTimer(running._id, userId);
  }

  const entry = await TimeEntry.findOne({ _id: entryId, userId });
  if (!entry) throw new Error("Time entry not found");

  entry.isRunning = true;
  entry.status = "running";
  entry.startTime = new Date();
  await entry.save();

  if (entry.taskId) {
    await Task.findByIdAndUpdate(entry.taskId, { activeTimerId: entry._id });
  }

  return await TimeEntry.findById(entry._id).populate("taskId projectId userId", "title name email avatar");
};

export const stopTimer = async (entryId, userId) => {
  const entry = await TimeEntry.findOne({ _id: entryId, userId });
  if (!entry) throw new Error("Time entry not found");

  if (entry.isRunning) {
    const now = new Date();
    const elapsedMinutes = Math.round((now - new Date(entry.startTime)) / 60000);
    entry.duration = (entry.duration || 0) + Math.max(0, elapsedMinutes);
    entry.isRunning = false;
  }

  entry.status = "completed";
  entry.endTime = new Date();
  await entry.save();

  // Recalculate Task totals
  if (entry.taskId) {
    const taskEntries = await TimeEntry.find({ taskId: entry.taskId, status: "completed" });
    const totalMin = taskEntries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const actualHrs = Number((totalMin / 60).toFixed(2));

    const task = await Task.findById(entry.taskId);
    if (task) {
      task.actualHours = actualHrs;
      task.activeTimerId = null;
      await task.save();

      // Overtime Notification
      if (task.overtime > 0 && task.userId) {
        await Notification.create({
          recipientId: task.userId,
          title: "Overtime Alert",
          message: `Task "${task.title}" has exceeded its estimated hours by ${task.overtime} hrs!`,
          type: "deadline_alert",
          isRead: false,
        });
      }
    }
  }

  // Recalculate Project totals
  if (entry.projectId) {
    const projEntries = await TimeEntry.find({ projectId: entry.projectId, status: "completed" });
    const totalMin = projEntries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const completedHrs = Number((totalMin / 60).toFixed(2));

    const proj = await Project.findById(entry.projectId);
    if (proj) {
      proj.completedHours = completedHrs;
      await proj.save();
    }
  }

  return await TimeEntry.findById(entry._id).populate("taskId projectId userId", "title name email avatar");
};

export const restartTimer = async (entryId, userId) => {
  const old = await TimeEntry.findById(entryId);
  if (!old) throw new Error("Previous time entry not found");

  return await startTimer({
    userId,
    taskId: old.taskId,
    projectId: old.projectId,
    description: old.description,
    workCategory: old.workCategory,
    billable: old.billable,
  });
};

export const manualEntry = async (data) => {
  const { userId, taskId, projectId, description, startTime, endTime, duration, breakTime, workCategory, billable } = data;

  let targetProjectId = projectId;
  if (taskId && !targetProjectId) {
    const task = await Task.findById(taskId);
    if (task && task.projectId) targetProjectId = task.projectId;
  }

  let finalDuration = duration || 0;
  if (!finalDuration && startTime && endTime) {
    finalDuration = Math.max(0, Math.round((new Date(endTime) - new Date(startTime)) / 60000) - (breakTime || 0));
  }

  const entry = await TimeEntry.create({
    userId,
    taskId: taskId || null,
    projectId: targetProjectId || null,
    description: description || "",
    startTime: startTime ? new Date(startTime) : new Date(),
    endTime: endTime ? new Date(endTime) : new Date(),
    duration: finalDuration,
    breakTime: breakTime || 0,
    workCategory: workCategory || "Development",
    billable: billable !== undefined ? billable : true,
    isRunning: false,
    status: "completed",
    type: "manual",
  });

  // Trigger recalculation by stopping (which sums durations)
  return await stopTimer(entry._id, userId);
};

export const editEntry = async (entryId, data) => {
  const entry = await TimeEntry.findByIdAndUpdate(entryId, data, { new: true });
  if (!entry) throw new Error("Time entry not found");
  return await stopTimer(entry._id, entry.userId);
};

export const deleteEntry = async (entryId) => {
  const entry = await TimeEntry.findById(entryId);
  if (!entry) throw new Error("Time entry not found");

  const { taskId, projectId, userId } = entry;
  await TimeEntry.findByIdAndDelete(entryId);

  if (taskId) {
    const taskEntries = await TimeEntry.find({ taskId, status: "completed" });
    const totalMin = taskEntries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const task = await Task.findById(taskId);
    if (task) {
      task.actualHours = Number((totalMin / 60).toFixed(2));
      if (task.activeTimerId?.toString() === entryId.toString()) task.activeTimerId = null;
      await task.save();
    }
  }

  if (projectId) {
    const projEntries = await TimeEntry.find({ projectId, status: "completed" });
    const totalMin = projEntries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const proj = await Project.findById(projectId);
    if (proj) {
      proj.completedHours = Number((totalMin / 60).toFixed(2));
      await proj.save();
    }
  }

  return { message: "Time entry deleted successfully" };
};

export const getEntries = async (filter = {}) => {
  const query = {};
  if (filter.userId) query.userId = filter.userId;
  if (filter.projectId) query.projectId = filter.projectId;
  if (filter.taskId) query.taskId = filter.taskId;
  if (filter.workCategory && filter.workCategory !== "All") query.workCategory = filter.workCategory;
  if (filter.billable !== undefined && filter.billable !== "all") {
    query.billable = filter.billable === "true" || filter.billable === true;
  }
  if (filter.search) {
    query.description = { $regex: filter.search, $options: "i" };
  }
  if (filter.startDate && filter.endDate) {
    query.startTime = { $gte: new Date(filter.startDate), $lte: new Date(filter.endDate) };
  }

  return await TimeEntry.find(query)
    .populate("taskId", "title status priority")
    .populate("projectId", "title status")
    .populate("userId", "name email avatar")
    .sort({ startTime: -1 });
};

// Timesheet Management
export const createTimesheet = async (data) => {
  const { userId, periodType, startDate, endDate, entries } = data;

  let timeEntries = [];
  if (entries && entries.length > 0) {
    timeEntries = await TimeEntry.find({ _id: { $in: entries } });
  } else {
    timeEntries = await TimeEntry.find({
      userId,
      startTime: { $gte: new Date(startDate), $lte: new Date(endDate) },
      status: "completed",
    });
  }

  const totalMin = timeEntries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  const billableMin = timeEntries.filter(e => e.billable).reduce((acc, curr) => acc + (curr.duration || 0), 0);

  return await Timesheet.create({
    userId,
    periodType: periodType || "weekly",
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    totalHours: Number((totalMin / 60).toFixed(2)),
    billableHours: Number((billableMin / 60).toFixed(2)),
    nonBillableHours: Number(((totalMin - billableMin) / 60).toFixed(2)),
    status: "submitted",
    submittedAt: new Date(),
    entries: timeEntries.map(e => e._id),
  });
};

export const getTimesheets = async (query = {}) => {
  const filter = {};
  if (query.userId) filter.userId = query.userId;
  if (query.status && query.status !== "all") filter.status = query.status;
  if (query.periodType && query.periodType !== "all") filter.periodType = query.periodType;

  return await Timesheet.find(filter)
    .populate("userId reviewedBy", "name email avatar")
    .populate({
      path: "entries",
      populate: { path: "taskId projectId", select: "title" }
    })
    .sort({ createdAt: -1 });
};

export const updateTimesheetStatus = async (id, { status, reviewNotes, reviewerId }) => {
  const ts = await Timesheet.findByIdAndUpdate(
    id,
    { status, reviewNotes: reviewNotes || "", reviewedBy: reviewerId, reviewedAt: new Date() },
    { new: true }
  ).populate("userId reviewedBy", "name email avatar");

  if (!ts) throw new Error("Timesheet not found");

  if (ts.userId && (status === "approved" || status === "rejected")) {
    await Notification.create({
      recipientId: ts.userId._id || ts.userId,
      title: `Timesheet ${status.toUpperCase()}`,
      message: `Your timesheet for ${new Date(ts.startDate).toLocaleDateString()} – ${new Date(ts.endDate).toLocaleDateString()} was ${status}. ${reviewNotes ? `Notes: ${reviewNotes}` : ""}`,
      type: "system",
      isRead: false,
    });
  }

  return ts;
};

// Aggregated Reports
export const getReports = async (filter = {}) => {
  const entries = await getEntries(filter);
  
  const totalMin = entries.reduce((acc, curr) => acc + (curr.duration || 0), 0);
  const billableMin = entries.filter(e => e.billable).reduce((acc, curr) => acc + (curr.duration || 0), 0);
  
  // By Work Category
  const byCategory = {};
  entries.forEach(e => {
    const cat = e.workCategory || "Other";
    byCategory[cat] = (byCategory[cat] || 0) + Number(((e.duration || 0) / 60).toFixed(2));
  });

  // By Project
  const byProject = {};
  entries.forEach(e => {
    const pName = e.projectId?.title || "No Project";
    byProject[pName] = (byProject[pName] || 0) + Number(((e.duration || 0) / 60).toFixed(2));
  });

  // Daily Trend (Last 7 days or filtered period)
  const byDate = {};
  entries.forEach(e => {
    const dStr = new Date(e.startTime).toISOString().slice(0, 10);
    byDate[dStr] = (byDate[dStr] || 0) + Number(((e.duration || 0) / 60).toFixed(2));
  });

  return {
    totalHours: Number((totalMin / 60).toFixed(2)),
    billableHours: Number((billableMin / 60).toFixed(2)),
    nonBillableHours: Number(((totalMin - billableMin) / 60).toFixed(2)),
    billablePercentage: totalMin > 0 ? Math.round((billableMin / totalMin) * 100) : 0,
    byCategory: Object.entries(byCategory).map(([name, hours]) => ({ name, hours: Number(hours.toFixed(2)) })),
    byProject: Object.entries(byProject).map(([name, hours]) => ({ name, hours: Number(hours.toFixed(2)) })),
    byDate: Object.entries(byDate).sort().map(([date, hours]) => ({ date, hours: Number(hours.toFixed(2)) })),
    entriesCount: entries.length,
  };
};
