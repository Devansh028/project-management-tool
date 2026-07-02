import * as timeService from "../services/timeService.js";

export const startTimer = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    if (!userId) return res.status(400).json({ message: "User ID is required" });
    const entry = await timeService.startTimer({ ...req.body, userId });
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
};

export const pauseTimer = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId || req.query.userId;
    const entry = await timeService.pauseTimer(req.params.id, userId);
    res.status(200).json(entry);
  } catch (err) {
    next(err);
  }
};

export const resumeTimer = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId || req.query.userId;
    const entry = await timeService.resumeTimer(req.params.id, userId);
    res.status(200).json(entry);
  } catch (err) {
    next(err);
  }
};

export const stopTimer = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId || req.query.userId;
    const entry = await timeService.stopTimer(req.params.id, userId);
    res.status(200).json(entry);
  } catch (err) {
    next(err);
  }
};

export const restartTimer = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    const entry = await timeService.restartTimer(req.params.id, userId);
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
};

export const manualEntry = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    if (!userId) return res.status(400).json({ message: "User ID is required" });
    const entry = await timeService.manualEntry({ ...req.body, userId });
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
};

export const editEntry = async (req, res, next) => {
  try {
    const entry = await timeService.editEntry(req.params.id, req.body);
    res.status(200).json(entry);
  } catch (err) {
    next(err);
  }
};

export const deleteEntry = async (req, res, next) => {
  try {
    const result = await timeService.deleteEntry(req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getEntries = async (req, res, next) => {
  try {
    const entries = await timeService.getEntries(req.query);
    res.status(200).json(entries);
  } catch (err) {
    next(err);
  }
};

export const createTimesheet = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    const ts = await timeService.createTimesheet({ ...req.body, userId });
    res.status(201).json(ts);
  } catch (err) {
    next(err);
  }
};

export const getTimesheets = async (req, res, next) => {
  try {
    const list = await timeService.getTimesheets(req.query);
    res.status(200).json(list);
  } catch (err) {
    next(err);
  }
};

export const updateTimesheetStatus = async (req, res, next) => {
  try {
    const reviewerId = req.user?.id || req.body.reviewerId;
    const ts = await timeService.updateTimesheetStatus(req.params.id, { ...req.body, reviewerId });
    res.status(200).json(ts);
  } catch (err) {
    next(err);
  }
};

export const getReports = async (req, res, next) => {
  try {
    const report = await timeService.getReports(req.query);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
};
