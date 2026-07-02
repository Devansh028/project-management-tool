import CalendarEvent from "../models/CalendarEvent.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";

export const createEventService = async (eventData) => {
  const event = await CalendarEvent.create(eventData);
  return event;
};

export const getAllEventsService = async (query = {}) => {
  const filter = { isArchived: query.isArchived === "true" || query.isArchived === true };

  if (query.projectId) filter.projectId = query.projectId;
  if (query.teamId) filter.teamId = query.teamId;
  if (query.workspaceId) filter.workspaceId = query.workspaceId;
  if (query.priority) filter.priority = query.priority;
  if (query.status) filter.status = query.status;
  if (query.eventType) filter.eventType = query.eventType;
  if (query.calendarType) filter.calendarType = query.calendarType;

  if (query.userId) {
    filter.$or = [
      { createdBy: query.userId },
      { attendees: query.userId },
      { assignedMembers: query.userId },
      { calendarType: "Company Calendar" },
    ];
  }

  if (query.search) {
    const regex = new RegExp(query.search, "i");
    filter.$or = [
      { title: regex },
      { description: regex },
      { location: regex },
      { notes: regex },
    ];
  }

  // Date window filter if provided
  if (query.start && query.end) {
    filter.start = { $lte: new Date(query.end) };
    filter.end = { $gte: new Date(query.start) };
  }

  const events = await CalendarEvent.find(filter)
    .populate("createdBy", "name email avatar")
    .populate("attendees", "name email avatar")
    .populate("assignedMembers", "name email avatar")
    .populate("projectId", "title status color")
    .populate("taskId", "title status priority")
    .sort({ start: 1 });

  // If includeTasks is requested or by default for comprehensive views, merge task & project deadlines
  if (query.includeTasks !== "false") {
    const taskFilter = { dueDate: { $exists: true, $ne: null } };
    if (query.projectId) taskFilter.projectId = query.projectId;
    if (query.userId) taskFilter.$or = [{ userId: query.userId }, { assignees: query.userId }];

    const tasks = await Task.find(taskFilter).populate("projectId", "title color");
    const taskEvents = tasks.map((t) => ({
      _id: `task-${t._id}`,
      taskId: t._id,
      title: `[Task] ${t.title}`,
      description: t.description || "Task due date",
      start: new Date(t.dueDate),
      end: new Date(new Date(t.dueDate).getTime() + 60 * 60 * 1000), // 1 hour window
      eventType: "Task Deadline",
      calendarType: "Project Calendar",
      priority: t.priority || "Medium",
      status: t.status === "completed" ? "confirmed" : "tentative",
      color: t.projectId?.color || "#ef4444",
      allDay: true,
      isTaskReference: true,
      projectId: t.projectId,
    }));

    // Merge and sort
    const combined = [...events, ...taskEvents].sort((a, b) => new Date(a.start) - new Date(b.start));
    return combined;
  }

  return events;
};

export const getEventByIdService = async (id) => {
  const event = await CalendarEvent.findById(id)
    .populate("createdBy", "name email avatar")
    .populate("attendees", "name email avatar")
    .populate("assignedMembers", "name email avatar")
    .populate("projectId", "title status")
    .populate("taskId", "title status");
  if (!event) throw new Error("Event not found");
  return event;
};

export const updateEventService = async (id, updateData) => {
  const event = await CalendarEvent.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
    .populate("createdBy", "name email avatar")
    .populate("attendees", "name email avatar");
  if (!event) throw new Error("Event not found");
  return event;
};

export const deleteEventService = async (id) => {
  const event = await CalendarEvent.findByIdAndDelete(id);
  if (!event) throw new Error("Event not found");
  return event;
};

export const duplicateEventService = async (id) => {
  const original = await CalendarEvent.findById(id);
  if (!original) throw new Error("Event not found");

  const duplicateData = original.toObject();
  delete duplicateData._id;
  delete duplicateData.createdAt;
  delete duplicateData.updatedAt;
  delete duplicateData.__v;
  duplicateData.title = `${original.title} (Copy)`;
  duplicateData.status = "tentative";

  const duplicate = await CalendarEvent.create(duplicateData);
  return duplicate;
};

export const archiveEventService = async (id) => {
  const event = await CalendarEvent.findByIdAndUpdate(id, { isArchived: true, status: "cancelled" }, { new: true });
  if (!event) throw new Error("Event not found");
  return event;
};

export const restoreEventService = async (id) => {
  const event = await CalendarEvent.findByIdAndUpdate(id, { isArchived: false, status: "confirmed" }, { new: true });
  if (!event) throw new Error("Event not found");
  return event;
};
