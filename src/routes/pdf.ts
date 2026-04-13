import express from "express";
import { generatePdf, getPdfStatus } from "../controllers/pdfController";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.post("/pdf/generate/:userId", authenticate, generatePdf);

router.get("/status/:userId", authenticate, getPdfStatus);

export default router;
