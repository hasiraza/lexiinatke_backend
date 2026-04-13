import express from "express";
import {
  addComment,
  deleteComment,
  getCommentsByUserAndType,
  updateComment,
} from "../controllers/comments";
import { authenticate } from "../middleware/auth";
const router = express.Router();

router.get("/comments", authenticate, getCommentsByUserAndType);
router.post("/comments", authenticate, addComment);
router.put("/comments/:id", authenticate, updateComment);
router.delete("/comments/:id", authenticate, deleteComment);

export default router;
