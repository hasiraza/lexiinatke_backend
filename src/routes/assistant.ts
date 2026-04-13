import express from "express";
import {
  callInfo,
  getFormResponses,
  getUserFormResponses,
  getVapiCallLogs,
  getWorkflowIdForUser,
  saveUserFormResponses,
} from "../controllers/assistant";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.get("/vapi-call-logs/:user_id", getVapiCallLogs);

router.post("/call-info/:user_id", callInfo);
router.get("/workflow", getWorkflowIdForUser);
router.get("/all-responses", getFormResponses);
router.post("/webhook", saveUserFormResponses);
router.get("/responses", authenticate, getUserFormResponses);

export default router;
