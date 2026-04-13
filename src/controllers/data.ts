import { Request, Response } from "express";
import pool from "../db";
import multer from "multer";
import path from "path";
import mime from "mime-types";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
dotenv.config();

export const saveClientIntakeForm = async (req: Request, res: Response) => {
  const { responses, language, application_id } = req.body;
  const userId = req.user?.user_id;

  if (!userId || !responses || typeof responses !== "object" || !language) {
    return res.status(400).json({
      success: false,
      message: "Invalid payload",
    });
  }

  const entries = Object.entries(responses);

  try {
    const insertQuery = `
      INSERT INTO user_responses (user_id, key_name, key_value, language)
      VALUES ($1, $2, $3, $4)
    `;

    for (const [key, value] of entries) {
      await pool.query(insertQuery, [userId, key, value, language]);
    }
    await pool.query(
      `UPDATE users SET is_application_created = TRUE WHERE user_id = $1`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: "Form submitted successfully",
    });
  } catch (err) {
    console.error("Error saving form data:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while saving data",
    });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/uploads");
  },
  filename: (req, file, cb) => {
    let ext = path.extname(file.originalname);

    if (!ext) {
      const guessedExt = mime.extension(file.mimetype);
      ext = guessedExt ? `.${guessedExt}` : "";
    }

    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage }).array("files");

export const handleFileUpload = (req: Request, res: Response) => {
  upload(req, res, async function (err) {
    if (err) {
      return res.status(500).json({ success: false, message: err.message });
    }

    const user_id = req?.user?.user_id;
    const document_type = req.body.document_type;
    const files = req.files as Express.Multer.File[];

    const fileTypes = Array.isArray(req.body.file_types)
      ? req.body.file_types
      : [req.body.file_types];

    if (!user_id || !document_type || !files || files.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const baseUrl = process.env.BASE_URL || "http://localhost:5000";

    const filePaths = files.map((file, index) => ({
      file_type: fileTypes[index] || document_type,
      file_path: `/uploads/${file.filename}`,
    }));

    try {
      const insertResult = await pool.query(
        `INSERT INTO document_uploads (user_id, document_type, file_paths)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [user_id, document_type, JSON.stringify(filePaths)]
      );

      const documents_id = insertResult.rows[0].id;

      res.json({
        success: true,
        documents_id,
        file_paths: filePaths.map((f) => `${baseUrl}${f.file_path}`),
      });
    } catch (dbErr) {
      console.error("DB error:", dbErr);
      res.status(500).json({ success: false, message: "Database error" });
    }
  });
};

export const getApplicationsByUserId = async (req: Request, res: Response) => {
  const { user_id } = req.params;

  if (!user_id) {
    return res.status(400).json({ success: false, message: "Missing user_id" });
  }

  try {
    // 1. Get user profile info
    const userResult = await pool.query(
      `SELECT user_id, full_name, email, phone, profile_image FROM users WHERE user_id = $1`,
      [user_id]
    );

    // Get user responses
    const responsesResult = await pool.query(
      `SELECT key_name, key_value, language FROM user_responses WHERE user_id = $1`,
      [user_id]
    );

    // Get PDF Summary
    const pdfSummaryResult = await pool.query(
      `SELECT is_completed_pdf, is_completed_pdf_url FROM user_responses WHERE user_id = $1`,
      [user_id]
    );

    // Get document uploads
    const documentsResult = await pool.query(
      `SELECT id AS document_id, document_type, file_paths FROM document_uploads WHERE user_id = $1`,
      [user_id]
    );

    const baseUrl = process.env.BASE_URL || "http://localhost:5000";

    const documents = documentsResult.rows.map((doc) => ({
      document_id: doc.document_id,
      document_type: doc.document_type,
      file_paths: doc.file_paths.map((f: any) => ({
        file_type: f.file_type,
        file_url: `${baseUrl}${f.file_path}`,
      })),
    }));
    const finalPdfSummary = {
      is_completed_pdf: pdfSummaryResult.rows[0]?.is_completed_pdf,
      is_completed_pdf_url: pdfSummaryResult.rows[0]?.is_completed_pdf_url
        ? `${baseUrl}${pdfSummaryResult.rows[0]?.is_completed_pdf_url}`
        : null,
    };
    return res.status(200).json({
      success: true,
      user_id,
      user: userResult.rows[0] || {},
      responses: responsesResult.rows,
      pdf_summary: finalPdfSummary || {},
      documents,
    });
  } catch (err) {
    console.error("Error fetching application by user_id:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getApplicationByDocumentId = async (
  req: Request,
  res: Response
) => {
  const { document_id } = req.params;

  if (!document_id) {
    return res
      .status(400)
      .json({ success: false, message: "Missing document_id" });
  }

  try {
    const docResult = await pool.query(
      `SELECT user_id, document_type, file_paths FROM document_uploads WHERE id = $1`,
      [document_id]
    );

    if (docResult.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Document not found" });
    }

    const { user_id, document_type, file_paths } = docResult.rows[0];

    // Determine if file_paths is already a parsed object or needs parsing
    const parsedPaths = Array.isArray(file_paths)
      ? file_paths
      : typeof file_paths === "string"
      ? JSON.parse(file_paths)
      : [];

    const baseUrl = process.env.BASE_URL || "http://localhost:5000";

    const fileUrls = parsedPaths.map((f: any) => ({
      file_type: f.file_type,
      file_url: `${baseUrl}${f.file_path}`,
    }));

    const responsesResult = await pool.query(
      `SELECT key_name, key_value, language FROM user_responses WHERE user_id = $1`,
      [user_id]
    );

    return res.status(200).json({
      success: true,
      document_id,
      user_id,
      document_type,
      file_paths: fileUrls,
      responses: responsesResult.rows,
    });
  } catch (err) {
    console.error("Error fetching application by document_id:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deleteUserApplication = async (req: Request, res: Response) => {
  const userId = req.params.userId;

  if (!userId) {
    return res
      .status(400)
      .json({ success: false, error: "Missing userId in URL" });
  }

  try {
    const { rows: userRows } = await pool.query(
      "SELECT * FROM users WHERE user_id = $1",
      [userId]
    );
    const { rows: docRows } = await pool.query(
      "SELECT * FROM document_uploads WHERE user_id = $1",
      [userId]
    );
    const { rows: responseRows } = await pool.query(
      "SELECT * FROM user_responses WHERE user_id = $1",
      [userId]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    await pool.query(
      `INSERT INTO deleted_applications (user_data, document_uploads_data, user_responses_data)
       VALUES ($1, $2, $3)`,
      [
        JSON.stringify(userRows[0]),
        JSON.stringify(docRows),
        JSON.stringify(responseRows),
      ]
    );

    await pool.query("DELETE FROM user_responses WHERE user_id = $1", [userId]);
    await pool.query("DELETE FROM document_uploads WHERE user_id = $1", [
      userId,
    ]);
    await pool.query("DELETE FROM users WHERE user_id = $1", [userId]);

    return res.status(200).json({
      success: true,
      message: "User application deleted and archived",
    });
  } catch (error: any) {
    console.error("Delete failed:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getDeletedApplications = async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, user_data, document_uploads_data, user_responses_data, deleted_at FROM deleted_applications ORDER BY deleted_at DESC"
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error: any) {
    console.error("Failed to fetch deleted applications:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Internal server error",
    });
  }
};

export const createVapiSession = async (req: Request, res: Response) => {
  const { language, form_type } = req.body;
  const userId = req.user?.user_id;

  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  try {
    const sessionId = uuidv4();

    // const checkQuery = await pool.query(
    //   "Select * From user where is_voice_bot_session_created = TRUE and user_id = $1",
    //   [userId]
    // );

    // if (checkQuery.rows.length > 0) {
    //   return res.status(400).json({
    //     success: false,
    //     error:
    //       "Apologize for inconvenience your are already created a session and we are already  have  your data so does  not need to talk to the voice bot",
    //   });
    // }

    await pool.query(
      `INSERT INTO assistant_sessions (session_id, user_id, language, form_type)
       VALUES ($1, $2, $3, $4)`,
      [sessionId, userId, language, form_type]
    );

    res.status(200).json({
      success: true,
      sessionId,
    });
  } catch (error) {
    console.error("Error creating  session:", error);
    res.status(500).json({
      success: false,
      error: error || "Failed to create  session",
    });
  }
};
