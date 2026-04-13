import { Router } from "express";
import {
  deleteLawyer,
  getClientStatusTable,
  getLawyers,
  getMyProfile,
  getNotesByClient,
  loginUser,
  registerClient,
  registerLawyer,
  resetPassword,
  sendForgotPasswordOtp,
  createApplicationNote,
  updateNote,
  updateUserDetails,
  verifyForgotPasswordOtp,
} from "../controllers/auth";
import { authenticate } from "../middleware/auth";
import { upload } from "../middleware/multer";

const router = Router();

router.post("/register", registerClient);
router.post("/login", loginUser);
router.post("/register-lawyer", authenticate, registerLawyer);
router.post("/forgot-password/send-otp", sendForgotPasswordOtp);
router.post("/forgot-password/verify-otp", verifyForgotPasswordOtp);
router.post("/forgot-password/reset", resetPassword);
router.get("/me", authenticate, getMyProfile);
router.put("/update", authenticate, upload.single("image"), updateUserDetails);
router.get("/clients/status-table", authenticate, getClientStatusTable);
router.get("/lawyers", authenticate, getLawyers);
router.delete("/lawyers/:lawyerId", authenticate, deleteLawyer);
router.post("/application-notes", authenticate, createApplicationNote);
router.put("/application-notes", authenticate, updateNote);
router.get("/application-notes", authenticate, getNotesByClient);

export default router;
