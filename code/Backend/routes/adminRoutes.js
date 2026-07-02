import express from "express";
import { registerAdmin, loginAdmin } from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/admin/register", registerAdmin);
router.post("/admin/login", loginAdmin);

// Example protected admin route
router.get("/profile", protect, adminOnly, (req, res) => {
  res.json({ message: "Admin verified", adminId: req.user.id });
});

export default router;
