import { loginAdminService, registerAdminService } from "../services/authService.js";

export const registerAdmin = async (req, res, next) => {
  try {
    const admin = await registerAdminService(req.body);
    res.status(201).json({ status: "success", message: "Account Created", data: admin });
  } catch (err) {
    next(err);
  }
};

export const loginAdmin = async (req, res, next) => {
  try {
    const { token, admin } = await loginAdminService(req.body);
    res.status(200).json({ status: "success", token, admin });
  } catch (err) {
    // Current frontend relies on "login fail" string for failure condition, adjusting for compatibility or standardizing
    res.json("login fail"); // maintaining frontend compatibility based on earlier code
  }
};
