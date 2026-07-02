import express from "express";
import * as workloadController from "../controllers/workloadController.js";

const router = express.Router();

router.get("/dashboard", workloadController.getDashboard);
router.get("/profile/:userId", workloadController.getEmployeeProfile);
router.post("/reassign", workloadController.reassignTask);
router.post("/transfer", workloadController.transferOwnership);

export default router;
