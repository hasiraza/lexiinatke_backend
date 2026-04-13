import pool from "../db";
import { createUserQuery } from "../queries/auth";
import { CreateUserInput, GetClientStatusFilters } from "../types/auth";

export const createUser = async (data: CreateUserInput) => {
  const values = [
    data.full_name,
    data.username,
    data.email,
    data.password,
    data.phone,
    data.role ?? "client",
    data.form_type,
    data.profile_image ?? "",
    JSON.stringify(data.required_documents),
    data.created_by ?? null,
  ];

  const res = await pool.query(createUserQuery, values);
  return res.rows[0];
};

export const getClientsByLawyer = async ({
  lawyerId,
  status,
  language,
  form_type,
  limit = 10,
  offset = 0,
}: GetClientStatusFilters) => {
  const values: any[] = [lawyerId];
  let index = 2;

  let whereClause = `
    WHERE u.created_by = $1
    AND u.role = 'client'
  `;

  if (form_type) {
    whereClause += ` AND u.form_type = $${index++}`;
    values.push(form_type);
  }

  if (language) {
    whereClause += ` AND s.language = $${index++}`;
    values.push(language);
  }

  const query = `
    SELECT 
      u.user_id,
      u.full_name,
      u.created_at,
      u.form_type,
      s.language,
      a.full_name AS assigned_attorney,
      COUNT(r.id) AS response_count,
      MAX(r.key_name) AS last_activity
    FROM users u
    LEFT JOIN users a ON u.created_by = a.user_id
    LEFT JOIN assistant_sessions s ON s.user_id = u.user_id
    LEFT JOIN user_responses r ON r.user_id = u.user_id
    ${whereClause}
    GROUP BY u.user_id, s.language, a.full_name
    ORDER BY u.created_at DESC
    LIMIT $${index++} OFFSET $${index}
  `;

  values.push(limit, offset);

  const result = await pool.query(query, values);

  return result.rows
    .map((row: any) => {
      let clientStatus = "Pending";
      if (Number(row.response_count) >= 1) {
        clientStatus = "Active";
      }
      if (Number(row.response_count) >= 5) {
        clientStatus = "Completed";
      }

      return {
        userId: row.user_id, // 👈 include the client ID here
        clientName: row.full_name,
        initiateDate: new Date(row.created_at).toLocaleDateString("en-GB"),
        status: clientStatus,
        formType: row.form_type,
        language: row.language,
        assignedAttorney: row.assigned_attorney || "N/A",
        lastActivity: row.last_activity || "No Activity",
      };
    })
    .filter((row: any) => {
      if (!status) return true;
      return row.status === status;
    });
};
