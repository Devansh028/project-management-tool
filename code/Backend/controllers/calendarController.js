import {
  createEventService,
  getAllEventsService,
  getEventByIdService,
  updateEventService,
  deleteEventService,
  duplicateEventService,
  archiveEventService,
  restoreEventService,
} from "../services/calendarService.js";

export const createEvent = async (req, res, next) => {
  try {
    const event = await createEventService(req.body);
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

export const getAllEvents = async (req, res, next) => {
  try {
    const events = await getAllEventsService(req.query);
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const event = await getEventByIdService(req.params.id);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const event = await updateEventService(req.params.id, req.body);
    res.status(200).json(event);
  } catch (err) {
    next(err);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    await deleteEventService(req.params.id);
    res.status(200).json({ message: "Event deleted successfully", id: req.params.id });
  } catch (err) {
    next(err);
  }
};

export const duplicateEvent = async (req, res, next) => {
  try {
    const event = await duplicateEventService(req.params.id);
    res.status(201).json({ message: "Event duplicated successfully", event });
  } catch (err) {
    next(err);
  }
};

export const archiveEvent = async (req, res, next) => {
  try {
    const event = await archiveEventService(req.params.id);
    res.status(200).json({ message: "Event archived successfully", event });
  } catch (err) {
    next(err);
  }
};

export const restoreEvent = async (req, res, next) => {
  try {
    const event = await restoreEventService(req.params.id);
    res.status(200).json({ message: "Event restored successfully", event });
  } catch (err) {
    next(err);
  }
};
