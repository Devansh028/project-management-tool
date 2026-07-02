import { getTimelineService, updateTaskScheduleService } from "../services/ganttService.js";

export const getTimeline = async (req, res, next) => {
  try {
    const timeline = await getTimelineService(req.query);
    res.status(200).json(timeline);
  } catch (err) {
    next(err);
  }
};

export const updateTaskSchedule = async (req, res, next) => {
  try {
    const { startDate, dueDate } = req.body;
    const task = await updateTaskScheduleService(req.params.taskId, { startDate, dueDate });
    res.status(200).json({ message: "Task schedule updated successfully", task });
  } catch (err) {
    next(err);
  }
};
