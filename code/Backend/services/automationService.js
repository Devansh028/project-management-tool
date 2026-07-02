import Task from "../models/Task.js";
import TaskDependency from "../models/TaskDependency.js";
import TaskHistory from "../models/TaskHistory.js";
import Notification from "../models/Notification.js";
import { emitToUser, emitToRoom } from "./socketService.js";

export const logTaskActivity = async ({
  taskId,
  userId,
  action,
  details = "",
  previousValue = null,
  newValue = null,
}) => {
  try {
    const history = await TaskHistory.create({
      taskId,
      userId,
      action,
      details,
      previousValue,
      newValue,
      timestamp: new Date(),
    });

    // Emit real-time audit log event
    emitToRoom(`task_${taskId}`, "task_activity", history);
    return history;
  } catch (err) {
    console.error("Automation logTaskActivity error:", err);
  }
};

export const checkAndUnblockDependencies = async (completedTaskId) => {
  try {
    const blockingDeps = await TaskDependency.find({
      sourceTaskId: completedTaskId,
      type: "blocking",
    }).populate("targetTaskId");

    for (const dep of blockingDeps) {
      const targetTask = dep.targetTaskId;
      if (!targetTask || targetTask.status === "completed") continue;

      // Check if ALL blocking tasks for this target are now completed
      const allBlockingForTarget = await TaskDependency.find({
        targetTaskId: targetTask._id,
        type: "blocking",
      }).populate("sourceTaskId");

      const stillBlocked = allBlockingForTarget.some(
        (d) => d.sourceTaskId && d.sourceTaskId.status !== "completed" && d.sourceTaskId.status !== "archived"
      );

      if (!stillBlocked) {
        const msg = `🎉 Dependency unblocked! You can now start work on "${targetTask.title}".`;
        
        // Log history
        await logTaskActivity({
          taskId: targetTask._id,
          action: "updated",
          details: `Unblocked because prerequisite task was completed.`,
        });

        // Notify assignees
        const targetUserIds = new Set();
        if (targetTask.userId) targetUserIds.add(targetTask.userId.toString());
        if (targetTask.assignees && targetTask.assignees.length > 0) {
          targetTask.assignees.forEach((a) => targetUserIds.add(a.toString()));
        }

        for (const uid of targetUserIds) {
          await Notification.create({
            recipientId: uid,
            type: "task_assigned",
            title: "Dependency Unblocked",
            message: msg,
            link: `/kanban`,
            isRead: false,
          });
          emitToUser(uid, "new_notification", { message: msg, link: "/kanban" });
        }
      }
    }
  } catch (err) {
    console.error("Automation checkAndUnblockDependencies error:", err);
  }
};

export const checkAndResetRecurringTasks = async (completedTask) => {
  try {
    if (!completedTask.isRecurring || completedTask.recurringInterval === "none") return;

    let nextDate = new Date();
    if (completedTask.dueDate) {
      nextDate = new Date(completedTask.dueDate);
    }

    const interval = completedTask.recurringInterval;
    if (interval === "daily") {
      nextDate.setDate(nextDate.getDate() + 1);
    } else if (interval === "weekly") {
      nextDate.setDate(nextDate.getDate() + 7);
    } else if (interval === "monthly") {
      nextDate.setMonth(nextDate.getMonth() + 1);
    } else if (interval === "yearly") {
      nextDate.setFullYear(nextDate.getFullYear() + 1);
    } else if (interval === "custom") {
      const days = completedTask.recurringCustomDays || 1;
      nextDate.setDate(nextDate.getDate() + days);
    }

    // Reset checklist completion
    const resetChecklist = (completedTask.checklist || []).map((item) => ({
      text: item.text,
      isCompleted: false,
    }));

    // Create duplicate task for next cycle
    const newTask = await Task.create({
      title: `${completedTask.title} (Cycle)`,
      description: completedTask.description,
      status: "todo",
      priority: completedTask.priority || "Medium",
      dueDate: nextDate,
      nextDueDate: nextDate,
      userId: completedTask.userId,
      assignees: completedTask.assignees || [],
      projectId: completedTask.projectId,
      boardId: completedTask.boardId,
      columnId: completedTask.columnId,
      labels: completedTask.labels || [],
      checklist: resetChecklist,
      isRecurring: true,
      recurringInterval: completedTask.recurringInterval,
      recurringCustomDays: completedTask.recurringCustomDays,
      estimatedHours: completedTask.estimatedHours || 0,
      swimlane: completedTask.swimlane || "Default",
      customFields: completedTask.customFields || [],
      coverImage: completedTask.coverImage,
    });

    await logTaskActivity({
      taskId: newTask._id,
      action: "created",
      details: `Generated automatically from recurring task schedule (Interval: ${interval}).`,
    });

    // Notify assignees
    const targetUserIds = new Set();
    if (newTask.userId) targetUserIds.add(newTask.userId.toString());
    if (newTask.assignees && newTask.assignees.length > 0) {
      newTask.assignees.forEach((a) => targetUserIds.add(a.toString()));
    }

    for (const uid of targetUserIds) {
      const msg = `🔄 Recurring task "${newTask.title}" generated for due date ${nextDate.toLocaleDateString()}.`;
      await Notification.create({
        recipientId: uid,
        type: "task_assigned",
        title: "Recurring Task Created",
        message: msg,
        link: `/kanban`,
        isRead: false,
      });
      emitToUser(uid, "new_notification", { message: msg, link: "/kanban" });
    }
  } catch (err) {
    console.error("Automation checkAndResetRecurringTasks error:", err);
  }
};
