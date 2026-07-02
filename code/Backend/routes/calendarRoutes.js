import express from "express";
import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  duplicateEvent,
  archiveEvent,
  restoreEvent,
} from "../controllers/calendarController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/events", createEvent);
router.post("/", createEvent);
router.get("/events", getAllEvents);
router.get("/", getAllEvents);
router.get("/events/:id", getEventById);
router.get("/:id", getEventById);
router.put("/events/:id", updateEvent);
router.put("/:id", updateEvent);
router.patch("/events/:id", updateEvent);
router.patch("/:id", updateEvent);
router.delete("/events/:id", deleteEvent);
router.delete("/:id", deleteEvent);
router.post("/events/:id/duplicate", duplicateEvent);
router.post("/:id/duplicate", duplicateEvent);
router.put("/events/:id/archive", archiveEvent);
router.put("/events/:id/restore", restoreEvent);

export default router;
