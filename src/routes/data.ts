import express from "express";
import {
  createVapiSession,
  deleteUserApplication,
  getApplicationByDocumentId,
  getApplicationsByUserId,
  getDeletedApplications,
  handleFileUpload,
  saveClientIntakeForm,
} from "../controllers/data";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.post("/client-intake", authenticate, saveClientIntakeForm);
router.delete("/users/:userId", deleteUserApplication);
router.get("/users/deleted", getDeletedApplications);
router.post("/upload-document", authenticate, handleFileUpload);
router.get("/applications/by-user/:user_id", getApplicationsByUserId);
router.get(
  "/applications/by-document/:document_id",
  getApplicationByDocumentId
);
router.post("/assistant/session", authenticate, createVapiSession);

export default router;
