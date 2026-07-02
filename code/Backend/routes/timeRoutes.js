import express from "express";
import * as timeController from "../controllers/timeController.js";

const router = express.Router();

// Timer Control Routes
router.post("/start", timeController.startTimer);
router.put("/pause/:id", timeController.pauseTimer);
router.put("/resume/:id", timeController.resumeTimer);
router.put("/stop/:id", timeController.stopTimer);
router.post("/restart/:id", timeController.restartTimer);
router.post("/manual", timeController.manualEntry);

// Reports & Timesheets
router.get("/reports", timeController.getReports);
router.post("/timesheets", timeController.createTimesheet);
router.get("/timesheets", timeController.getTimesheets);
router.put("/timesheets/:id/status", timeController.updateTimesheetStatus);

// CRUD for Time Entries
router.get("/", timeController.getEntries);
router.put("/:id", timeController.editEntry);
router.delete("/:id", timeController.deleteEntry);

export default router;
