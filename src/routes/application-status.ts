import express from "express";
import {
  getApplicationStatus,
  createApplicationStatus,
  updateApplicationStatus,
  deleteApplicationStatus,
} from "../controllers/application-status";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.get("/application-status/:user_id", getApplicationStatus);
router.post("/application-status", authenticate, createApplicationStatus);
router.put("/application-status/:id", authenticate, updateApplicationStatus);
router.delete("/application-status/:id", authenticate, deleteApplicationStatus);

export default router;
