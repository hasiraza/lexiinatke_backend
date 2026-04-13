import pool from "../db";
import { Request, Response } from "express";

export const getApplicationStatus = async (req: Request, res: Response) => {
  try {
    const { user_id } = req.params;

    const result = await pool.query(
      `
        SELECT 
          a.id,
          a.user_id,
          a.status,
          a.message,
          a.lawyer_id,
          lu.full_name AS lawyer_name,
          uu.full_name AS user_full_name,  -- client's full name
          uu.username AS username,         -- client's username
          a.updated_at,
          a.created_at
        FROM application_status a
        JOIN users lu ON lu.user_id = a.lawyer_id
        JOIN users uu ON uu.user_id = a.user_id
        WHERE a.user_id = $1
        ORDER BY a.created_at DESC;
        `,
      [user_id]
    );

    res.status(200).json({
      success: true,
      application_status: result.rows || [],
    });
  } catch (error) {
    console.error("Error getting application status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const createApplicationStatus = async (req: Request, res: Response) => {
  try {
    const { user_id, status, message } = req.body;
    const lawyer_id = req.user?.user_id;

    if (!user_id || !status || !message || !lawyer_id) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const result = await pool.query(
      `INSERT INTO application_status (user_id, status, message, lawyer_id) VALUES ($1, $2, $3, $4)`,
      [user_id, status, message, lawyer_id]
    );

    res.status(200).json({
      success: true,
      message: "Application status created successfully",
      result: result.rows[0],
    });
  } catch (error) {
    console.error("Error creating application status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateApplicationStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, message } = req.body;
    const lawyer_id = req.user?.user_id;

    if (!id || !status || !message || !lawyer_id) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const result = await pool.query(
      `UPDATE application_status SET status = $1, message = $2 WHERE id = $3 AND lawyer_id = $4`,
      [status, message, id, lawyer_id]
    );

    res.status(200).json({
      success: true,
      message: "Application status updated successfully",
      result: result.rows[0],
    });
  } catch (error) {
    console.error("Error updating application status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteApplicationStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const lawyer_id = req.user?.user_id;
    console.log("id", id);
    console.log("lawyer_id", lawyer_id);

    if (!id || !lawyer_id) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const result = await pool.query(
      `DELETE FROM application_status WHERE id = $1 AND lawyer_id = $2 RETURNING *`,
      [id, lawyer_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Status not found or you don't have permission to delete it",
      });
    }

    res.status(200).json({
      success: true,
      message: "Application status deleted successfully",
      deleted: result.rows[0],
    });
  } catch (error) {
    console.error("Error deleting application status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
