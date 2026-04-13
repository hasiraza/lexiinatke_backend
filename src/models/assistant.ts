import pool from "../db";

export const getWorkflowByFilters = async (
  language: string,
  visa_type: string
) => {
  const res = await pool.query(
    "SELECT * FROM workflows WHERE language = $1 AND visa_type = $2 LIMIT 1",
    [language, visa_type]
  );
  return res.rows[0]; // or undefined
};
