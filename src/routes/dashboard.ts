import { Router } from "express";
import {
  getClientDashboardData,
  getDashboardStats,
} from "../controllers/dashboard";
import { authenticate } from "../middleware/auth";

const router = Router();

router.get("/dashboard", getDashboardStats);
router.get("/dashboard/client", authenticate, getClientDashboardData);

export default router;
