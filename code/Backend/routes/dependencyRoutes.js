import express from "express";
import {
  createDependency,
  getAllDependencies,
  getDependencyById,
  updateDependency,
  deleteDependency,
} from "../controllers/dependencyController.js";

const router = express.Router();

router.post("/dependencies", createDependency);
router.post("/", createDependency);
router.get("/dependencies", getAllDependencies);
router.get("/", getAllDependencies);
router.get("/dependencies/:id", getDependencyById);
router.get("/:id", getDependencyById);
router.put("/dependencies/:id", updateDependency);
router.put("/:id", updateDependency);
router.delete("/dependencies/:id", deleteDependency);
router.delete("/:id", deleteDependency);

export default router;
