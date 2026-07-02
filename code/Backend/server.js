import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import calendarRoutes from "./routes/calendarRoutes.js";
import dependencyRoutes from "./routes/dependencyRoutes.js";
import milestoneRoutes from "./routes/milestoneRoutes.js";
import ganttRoutes from "./routes/ganttRoutes.js";
import timeRoutes from "./routes/timeRoutes.js";
import workloadRoutes from "./routes/workloadRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import kanbanAdvancedRoutes from "./routes/kanbanAdvancedRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import preferenceRoutes from "./routes/preferenceRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import http from "http";
import { initSocket } from "./services/socketService.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();
const app = express();
app.use(express.json());

// ✅ FIX: Allow credentials from Vite dev server (ports 3000-3010)
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:3001",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

// MongoDB Connection
connectDB(process.env.MONGO_URI || "mongodb://localhost:27017/ELF");

// Routes
app.use("/", adminRoutes);
app.use("/", userRoutes);
app.use("/", taskRoutes);
app.use("/", projectRoutes);
app.use("/api/v1/calendar", calendarRoutes);
app.use("/calendar", calendarRoutes);
app.use("/api/v1/dependencies", dependencyRoutes);
app.use("/dependencies", dependencyRoutes);
app.use("/api/v1/milestones", milestoneRoutes);
app.use("/milestones", milestoneRoutes);
app.use("/api/v1/gantt", ganttRoutes);
app.use("/gantt", ganttRoutes);
app.use("/api/v1/time", timeRoutes);
app.use("/time", timeRoutes);
app.use("/api/v1/workload", workloadRoutes);
app.use("/workload", workloadRoutes);
app.use("/api/v1/chat", chatRoutes);
app.use("/chat", chatRoutes);
app.use("/api/v1/kanban-advanced", kanbanAdvancedRoutes);
app.use("/kanban-advanced", kanbanAdvancedRoutes);
app.use("/api/v1/search", searchRoutes);
app.use("/search", searchRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/notifications", notificationRoutes);
app.use("/api/v1", preferenceRoutes);
app.use("/", preferenceRoutes);
app.use("/api/v1", teamRoutes);
app.use("/", teamRoutes);

// Global Error Handler Middleware
app.use(errorHandler);

// Start Server with Socket.IO
const PORT = process.env.PORT || 7000;
const httpServer = http.createServer(app);
initSocket(httpServer);
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
