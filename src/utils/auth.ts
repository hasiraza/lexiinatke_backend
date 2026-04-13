// src/db/users.ts
import pool from "../db";

/**
 * Fetch a single user row by user_id.
 *
 * @param userId  The UUID (or PK) of the user
 * @returns       The user record if found, otherwise null
 */
export async function getUserById(userId: string) {
  const { rows } = await pool.query(
    `SELECT *
       FROM users
      WHERE user_id = $1
      LIMIT 1`,
    [userId]
  );

  return rows[0] ?? null;
}

export const getUserByEmail = async (email: string) => {
  const res = await pool.query(
    `SELECT 
      user_id,
      full_name,
      username,
      email,
      password,
      phone,
      role,
      form_type,
      profile_image,
      otp,
      otp_expires,
      created_by,
      created_at
    FROM users
    WHERE email = $1
    LIMIT 1`,
    [email]
  );

  return res.rows[0]; // returns full user object or undefined
};

export const getUserByEmailOrPhone = async (
  type: "email" | "phone",
  value: string
) => {
  const column = type === "email" ? "email" : "phone";
  const result = await pool.query(`SELECT * FROM users WHERE ${column} = $1`, [
    value,
  ]);
  return result.rows[0];
};

export const updateUserOtp = async (
  user_id: string,
  otp: string,
  expires: Date
) => {
  await pool.query(`UPDATE users SET otp=$1, otp_expires=$2 WHERE user_id=$3`, [
    otp,
    expires,
    user_id,
  ]);
};
