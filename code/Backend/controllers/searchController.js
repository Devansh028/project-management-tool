import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import CalendarEvent from "../models/CalendarEvent.js";
import Message from "../models/Message.js";

export const globalSearch = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === "") {
      return res.status(200).json({
        status: "success",
        results: {
          projects: [],
          tasks: [],
          users: [],
          events: [],
          messages: []
        }
      });
    }

    const regex = new RegExp(q.trim(), "i");

    const [projects, tasks, users, events, messages] = await Promise.all([
      Project.find({ $or: [{ description: regex }, { title: regex }] }).limit(10),
      Task.find({ $or: [{ title: regex }, { description: regex }] }).limit(10),
      User.find({ $or: [{ name: regex }, { email: regex }, { role: regex }] }).select("-password").limit(10),
      CalendarEvent.find({ $or: [{ title: regex }, { description: regex }] }).limit(10),
      Message.find({ content: regex }).populate("senderId", "name email").limit(10)
    ]);

    res.status(200).json({
      status: "success",
      results: {
        projects,
        tasks,
        users,
        events,
        messages
      }
    });
  } catch (err) {
    next(err);
  }
};
