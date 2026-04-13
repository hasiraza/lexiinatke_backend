import { Request, Response } from "express";
import pool from "../db";

export const addComment = async (req: Request, res: Response) => {
  const { user_id, created_by, comment, type, role } = req.body;

  if (!user_id || !created_by || !comment || !type || !role) {
    return res.status(400).json({ success: false, error: "Missing fields" });
  }

  try {
    await pool.query(
      `INSERT INTO comments (user_id, created_by, comment, type, role)
       VALUES ($1, $2, $3, $4, $5)`,
      [user_id, created_by, comment, type, role]
    );

    return res.status(200).json({
      success: true,
      message: "Comment added successfully",
    });
  } catch (err: any) {
    console.error("Add comment failed:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

export const getCommentsByUserAndType = async (req: Request, res: Response) => {
  const { user_id, type, current_user_id } = req.query;

  if (!user_id || !type || !current_user_id) {
    return res.status(400).json({
      success: false,
      error: "Missing user_id, type, or current_user_id",
    });
  }

  try {
    const result = await pool.query(
      `
  SELECT 
    c.*, 
    u.username, 
    u.profile_image,
    (c.created_by = $3) AS "canEditOrDelete"
  FROM comments c
  JOIN users u ON u.user_id = c.created_by
  WHERE c.user_id = $1 AND c.type = $2
  ORDER BY c.created_at DESC
  `,
      [user_id, type, current_user_id]
    );

    return res.status(200).json({
      success: true,
      comments: result.rows,
    });
  } catch (err: any) {
    console.error("Get comments failed:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

export const updateComment = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { comment } = req.body;

  if (!id || !comment) {
    return res
      .status(400)
      .json({ success: false, error: "Missing id or comment" });
  }

  try {
    // Check if comment exists
    const check = await pool.query(`SELECT * FROM comments WHERE id = $1`, [
      id,
    ]);
    if (check.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: "Comment not found" });
    }

    // Update comment
    await pool.query(
      `UPDATE comments SET comment = $1, updated_at = NOW() WHERE id = $2`,
      [comment, id]
    );

    return res.status(200).json({ success: true, message: "Comment updated" });
  } catch (err: any) {
    console.error("Update comment failed:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

export const deleteComment = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    return res
      .status(400)
      .json({ success: false, error: "Missing comment id" });
  }

  try {
    const check = await pool.query(`SELECT * FROM comments WHERE id = $1`, [
      id,
    ]);
    if (check.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: "Comment not found" });
    }

    // Delete comment
    await pool.query(`DELETE FROM comments WHERE id = $1`, [id]);

    return res.status(200).json({ success: true, message: "Comment deleted" });
  } catch (err: any) {
    console.error("Delete comment failed:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
