import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace("/api/v1", "").replace("/api", "")
  : "http://localhost:7000";

let socket = null;
const pendingListeners = [];

const attachPendingListeners = () => {
  if (!socket) return;
  pendingListeners.forEach(({ event, callback }) => socket.on(event, callback));
  pendingListeners.length = 0;
};

export const connectSocket = (userId) => {
  if (!userId || userId === "undefined") return null;
  if (!socket || !socket.connected) {
    socket = io(SOCKET_URL, {
      query: { userId: String(userId) },
      auth: { userId: String(userId) },
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    socket.on("connect", () => {
      if (import.meta.env.DEV) {
        console.log("Connected to Socket.IO:", socket.id);
      }
      attachPendingListeners();
    });

    socket.on("disconnect", (reason) => {
      if (import.meta.env.DEV) {
        console.log("Disconnected from Socket.IO:", reason);
      }
    });
  } else {
    attachPendingListeners();
  }
  return socket;
};

export const getSocket = () => {
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinRoom = (conversationId) => {
  if (socket && socket.connected && conversationId) {
    socket.emit("join_room", { conversationId });
  }
};

export const leaveRoom = (conversationId) => {
  if (socket && socket.connected && conversationId) {
    socket.emit("leave_room", { conversationId });
  }
};

export const emitTyping = (conversationId, userName) => {
  if (socket && socket.connected && conversationId) {
    socket.emit("typing", { conversationId, userName });
  }
};

export const emitStopTyping = (conversationId) => {
  if (socket && socket.connected && conversationId) {
    socket.emit("stop_typing", { conversationId });
  }
};

export const emitSetStatus = (status) => {
  if (socket && socket.connected && status) {
    socket.emit("set_status", { status });
  }
};

export const emitMarkSeen = (conversationId, messageIds = []) => {
  if (socket && socket.connected && conversationId) {
    socket.emit("mark_seen", { conversationId, messageIds });
  }
};

const socketService = {
  connectSocket,
  getSocket,
  disconnectSocket,
  joinRoom,
  leaveRoom,
  emitTyping,
  emitStopTyping,
  emitSetStatus,
  emitMarkSeen,
  on: (event, callback) => {
    if (socket) {
      socket.on(event, callback);
    } else {
      pendingListeners.push({ event, callback });
    }
  },
  off: (event, callback) => {
    if (socket) socket.off(event, callback);
    const idx = pendingListeners.findIndex((l) => l.event === event && l.callback === callback);
    if (idx !== -1) pendingListeners.splice(idx, 1);
  },
  emit: (event, data) => {
    if (socket && socket.connected) socket.emit(event, data);
  }
};

export default socketService;
