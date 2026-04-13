import { Request, Response } from "express";
import pool from "../db/index";
import { DASHBOARD_QUERIES } from "../queries/dashboard";

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const [activeClientsRes, startedRes, completedRes, pendingRes] =
      await Promise.all([
        pool.query(DASHBOARD_QUERIES.activeClients),
        pool.query(DASHBOARD_QUERIES.applicationStarted),
        pool.query(DASHBOARD_QUERIES.applicationCompleted),
        pool.query(DASHBOARD_QUERIES.applicationPending),
      ]);

    const activeClients = parseInt(activeClientsRes.rows[0].count);
    const applicationStarted = parseInt(startedRes.rows[0].count);
    const applicationCompleted = parseInt(completedRes.rows[0].count);
    const applicationPending = parseInt(pendingRes.rows[0].count);

    res.status(200).json({
      success: true,
      data: {
        activeClients: {
          count: activeClients,
          change: 8.3,
          trend: "up",
        },
        applicationStarted: {
          count: applicationStarted,
          change: 6.5,
          trend: "up",
        },
        applicationCompleted: {
          count: applicationCompleted,
          change: 3.2,
          trend: "up",
        },
        applicationPending: {
          count: applicationPending,
          change: 4.5,
          trend: "down",
        },
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getClientDashboardData = async (req: Request, res: Response) => {
  const user_id = req.user?.user_id;

  if (!user_id) {
    return res.status(400).json({ error: "User ID missing" });
  }

  try {
    const clientQuery = `
      SELECT 
        u.full_name AS client_name,
        u.form_type,
        u.created_at AS submitted_date,
        u.created_by,
        l.full_name AS lawyer_name
      FROM users u
      LEFT JOIN users l ON u.created_by = l.user_id
      WHERE u.user_id = $1
    `;
    const clientResult = await pool.query(clientQuery, [user_id]);
    if (clientResult.rowCount === 0) {
      return res.status(404).json({ error: "Client not found" });
    }
    const client = clientResult.rows[0];

    const responsesQuery = `
      SELECT key_name, key_value, created_at
      FROM user_responses
      WHERE user_id = $1
    `;
    const responsesResult = await pool.query(responsesQuery, [user_id]);

    const applicationData = responsesResult.rows;
    const baseUrl = process.env.BASE_URL || "http://localhost:5000";
    const docQuery = `
      SELECT document_type, file_paths, created_at
      FROM document_uploads
      WHERE user_id = $1
    `;
    const docsResult = await pool.query(docQuery, [user_id]);
    const documents = docsResult.rows.map((doc) => ({
      ...doc,
      file_paths: doc.file_paths.map((file: any) => ({
        ...file,
        file_path: `${baseUrl}${file.file_path.startsWith("/") ? "" : "/"}${
          file.file_path
        }`,
      })),
    }));

    const totalDocuments = documents.length;

    let status = "Application Submitted";
    let progress = 0;

    if (totalDocuments > 0) {
      status = "Documents Uploaded";
      progress = 25;
    }
    if (totalDocuments > 3) {
      status = "Under Review";
      progress = 50;
    }
    if (
      progress >= 50 &&
      responsesResult &&
      typeof responsesResult.rowCount === "number" &&
      responsesResult.rowCount > 5
    ) {
      status = "Legal Review";
      progress = 75;
    }

    if (progress >= 75 && Math.random() > 0.5) {
      status = "Decision";
      progress = 100;
    }

    // 5️⃣ Get last updated date
    const lastUpdatedDateQuery = `
      SELECT MAX(updated_at) AS last_updated
      FROM (
        SELECT created_at AS updated_at FROM document_uploads WHERE user_id = $1
        UNION
        SELECT created_at AS updated_at FROM user_responses WHERE user_id = $1
      ) sub
    `;
    const lastUpdatedResult = await pool.query(lastUpdatedDateQuery, [user_id]);
    const lastUpdated = lastUpdatedResult.rows[0]?.last_updated;
    // Build application progress dynamically with 'current' key
    const applicationProgress = [
      { step: "Application Submitted", completed: progress >= 0 },
      { step: "Documents Uploaded", completed: progress >= 25 },
      { step: "Under Review", completed: progress >= 50, eta: "3-5 days" },
      { step: "Legal Review", completed: progress >= 75 },
      { step: "Decision", completed: progress === 100 },
    ].map((step) => ({
      ...step,
      current: step.step === status, // mark current step
    }));

    // 6️⃣ Final response
    return res.json({
      stats: {
        status,
        progress,
        totalDocuments,
        totalResponses: applicationData.length,
      },
      overview: {
        submittedDate: client.submitted_date,
        lastUpdated,
        lawyerName: client.lawyer_name,
        applicationProgress: applicationProgress,
      },
      applicationData,
      documents,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
