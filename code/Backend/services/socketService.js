import { Server } from "socket.io";
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";

let io = null;
const connectedUsers = new Map(); // userId -> Set<socketId>
const userStatuses = new Map(); // userId -> { status: string, lastSeen: Date }

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PUT", "DELETE"],
    },
  });

  io.on("connection", (socket) => {
    const userId = socket.handshake.query?.userId || socket.handshake.auth?.userId;
    if (userId && userId !== "undefined") {
      if (!connectedUsers.has(userId)) {
        connectedUsers.set(userId, new Set());
      }
      connectedUsers.get(userId).add(socket.id);

      // Set user status to online
      userStatuses.set(userId, { status: "online", lastSeen: new Date() });

      // Join user's personal notification channel
      socket.join(`user_${userId}`);

      // Broadcast status change to all connected clients
      io.emit("status_changed", {
        userId,
        status: "online",
        lastSeen: new Date(),
      });
      io.emit("user_online", { userId });
    }

    // Join a conversation room
    socket.on("join_room", ({ conversationId }) => {
      if (conversationId) {
        socket.join(conversationId);
        socket.to(conversationId).emit("user_joined", {
          conversationId,
          userId,
          socketId: socket.id,
        });
      }
    });

    // Leave a conversation room
    socket.on("leave_room", ({ conversationId }) => {
      if (conversationId) {
        socket.leave(conversationId);
        socket.to(conversationId).emit("user_left", {
          conversationId,
          userId,
        });
      }
    });

    // Typing indicators
    socket.on("typing", ({ conversationId, userName }) => {
      if (conversationId) {
        socket.to(conversationId).emit("typing", {
          conversationId,
          userId,
          userName: userName || "Someone",
        });
      }
    });

    socket.on("stop_typing", ({ conversationId }) => {
      if (conversationId) {
        socket.to(conversationId).emit("stop_typing", {
          conversationId,
          userId,
        });
      }
    });

    // Set status (online, offline, busy, away, dnd)
    socket.on("set_status", ({ status }) => {
      if (userId && ["online", "offline", "busy", "away", "dnd"].includes(status)) {
        userStatuses.set(userId, { status, lastSeen: new Date() });
        io.emit("status_changed", {
          userId,
          status,
          lastSeen: new Date(),
        });
      }
    });

    // Mark messages as seen in real-time
    socket.on("mark_seen", async ({ conversationId, messageIds }) => {
      if (!userId || !conversationId) return;
      try {
        const now = new Date();
        if (messageIds && messageIds.length > 0) {
          await Message.updateMany(
            { _id: { $in: messageIds }, "readBy.userId": { $ne: userId } },
            { $push: { readBy: { userId, readAt: now } } }
          );
        } else {
          await Message.updateMany(
            { conversationId, "readBy.userId": { $ne: userId } },
            { $push: { readBy: { userId, readAt: now } } }
          );
        }
        io.to(conversationId).emit("message_seen", {
          conversationId,
          userId,
          readAt: now,
        });
      } catch (err) {
        console.error("Socket mark_seen error:", err);
      }
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      if (userId && connectedUsers.has(userId)) {
        const sockets = connectedUsers.get(userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          connectedUsers.delete(userId);
          const now = new Date();
          userStatuses.set(userId, { status: "offline", lastSeen: now });
          io.emit("status_changed", {
            userId,
            status: "offline",
            lastSeen: now,
          });
          io.emit("user_offline", { userId, lastSeen: now });
        }
      }
    });
  });

  console.log("🚀 Socket.IO Server initialized and listening for real-time events");
  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized yet");
  }
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io && userId) {
    io.to(`user_${userId}`).emit(event, data);
  }
};

export const emitToRoom = (roomId, event, data) => {
  if (io && roomId) {
    io.to(roomId).emit(event, data);
  }
};

export const getUserStatus = (userId) => {
  if (userStatuses.has(userId)) {
    return userStatuses.get(userId);
  }
  return { status: "offline", lastSeen: null };
};

export const getAllUserStatuses = () => {
  const obj = {};
  userStatuses.forEach((val, key) => {
    obj[key] = val;
  });
  return obj;
};
