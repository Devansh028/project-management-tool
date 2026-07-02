import Notification from "../models/Notification.js";
import { emitToUser } from "../services/socketService.js";

const getAuthUserId = (req) => req.user?.id || req.user?._id;

export const getNotifications = async (req, res, next) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({ status: "fail", message: "Authentication required" });
    }
    const { archived } = req.query;
    const filter = { recipientId: userId };
    if (archived === "true") {
      filter.isArchived = true;
    } else {
      filter.isArchived = false;
    }

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ status: "success", count: notifications.length, notifications });
  } catch (err) {
    next(err);
  }
};

export const createNotification = async (req, res, next) => {
  try {
    const { recipientId, senderId, senderName, type, title, message, link } = req.body;
    const authUserId = getAuthUserId(req);
    const notification = await Notification.create({
      recipientId: recipientId || authUserId,
      senderId: senderId || authUserId,
      senderName: senderName || "System",
      type: type || "system",
      title,
      message,
      link: link || ""
    });

    try {
      emitToUser(notification.recipientId.toString(), "new_notification", notification);
    } catch (e) {
      console.warn("Socket notification emit error:", e.message);
    }

    res.status(201).json({ status: "success", notification });
  } catch (err) {
    next(err);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = getAuthUserId(req);
    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ status: "fail", message: "Notification not found" });
    }
    res.status(200).json({ status: "success", notification });
  } catch (err) {
    next(err);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({ status: "fail", message: "Authentication required" });
    }
    await Notification.updateMany(
      { recipientId: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    res.status(200).json({ status: "success", message: "All notifications marked as read" });
  } catch (err) {
    next(err);
  }
};

export const archiveNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = getAuthUserId(req);
    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId: userId },
      { isArchived: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ status: "fail", message: "Notification not found" });
    }
    res.status(200).json({ status: "success", notification });
  } catch (err) {
    next(err);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = getAuthUserId(req);
    const notification = await Notification.findOneAndDelete({ _id: id, recipientId: userId });
    if (!notification) {
      return res.status(404).json({ status: "fail", message: "Notification not found" });
    }
    res.status(200).json({ status: "success", message: "Notification deleted successfully" });
  } catch (err) {
    next(err);
  }
};
