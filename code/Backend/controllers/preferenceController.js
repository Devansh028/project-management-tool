import UserPreference from "../models/UserPreference.js";
import Setting from "../models/Setting.js";

export const getUserPreferences = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.params.userId || req.query.userId;
    if (!userId) {
      return res.status(400).json({ status: "fail", message: "User ID required" });
    }

    let pref = await UserPreference.findOne({ userId });
    if (!pref) {
      pref = await UserPreference.create({ userId });
    }
    res.status(200).json({ status: "success", preferences: pref });
  } catch (err) {
    next(err);
  }
};

export const updateUserPreferences = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.params.userId || req.body.userId;
    if (!userId) {
      return res.status(400).json({ status: "fail", message: "User ID required" });
    }

    const pref = await UserPreference.findOneAndUpdate(
      { userId },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.status(200).json({ status: "success", preferences: pref });
  } catch (err) {
    next(err);
  }
};

export const getSettings = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const settings = await Setting.find(filter);
    res.status(200).json({ status: "success", settings });
  } catch (err) {
    next(err);
  }
};

export const updateSetting = async (req, res, next) => {
  try {
    const { key, value, category, description } = req.body;
    const setting = await Setting.findOneAndUpdate(
      { key },
      { $set: { value, category: category || "general", description: description || "" } },
      { new: true, upsert: true }
    );
    res.status(200).json({ status: "success", setting });
  } catch (err) {
    next(err);
  }
};
