import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db";
import {
  validateLawyerInput,
  validateLoginInput,
  validateUserInput,
} from "../validation/auth";
import { createUser, getClientsByLawyer } from "../models/auth";
import { sendClientCreatedEmail, sendOtpToEmail } from "../utils/email";
import {
  getUserByEmail,
  getUserByEmailOrPhone,
  getUserById,
  updateUserOtp,
} from "../utils/auth";
import { JWT_SECRET } from "../config/env";

export const registerClient = async (req: Request, res: Response) => {
  const err = validateUserInput(req.body);
  if (err) return res.status(400).json({ error: err });

  const existing = await getUserByEmail(req.body.email);
  if (existing)
    return res.status(409).json({ error: "Email already registered, try another one" });

  const plainPassword = req.body.password;
  const hashed = await bcrypt.hash(plainPassword, 10);

  const lawyerId = req.body.created_by;
  if (!lawyerId) return res.status(400).json({ error: "Lawyer id required" });

  const lawyer = await getUserById(lawyerId);
  if (!lawyer) return res.status(404).json({ error: "Lawyer not found" });
  if (lawyer.role !== "lawyer")
    return res.status(403).json({ error: "User is not authorised to create clients" });

  try {
    const profile_image =
      "https://img.freepik.com/premium-vector/male-face-avatar-icon-set-flat-design-social-media-profiles_1281173-3806.jpg?semt=ais_hybrid&w=740";
    const client = await createUser({
      ...req.body,
      password: hashed,
      role: "client",
      profile_image,
      created_by: lawyer.user_id,
    });

    await sendClientCreatedEmail({
      to: client.email,
      clientName: client.full_name,
      clientEmail: client.email,
      lawyerName: lawyer.full_name,
      password: plainPassword,
    });

    res.status(200).json({ message: "Client created successfully", client });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

export const registerLawyer = async (req: Request, res: Response) => {
  const err = validateLawyerInput(req.body);
  if (err) return res.status(400).json({ error: err });

  const hashed = await bcrypt.hash(req.body.password, 10);

  try {
    if (req.body.email) {
      const existing = await getUserByEmail(req.body.email);
      if (existing)
        return res.status(409).json({ error: "Email already registered, try another one" });
    }

    const lawyer = await createUser({
      ...req.body,
      password: hashed,
      role: "lawyer",
      form_type: "N/A",
      created_by: req.user?.user_id,
      required_documents: [],
      profile_image:
        "https://img.freepik.com/premium-vector/male-face-avatar-icon-set-flat-design-social-media-profiles_1281173-3806.jpg?semt=ais_hybrid&w=740",
    });

    res.status(200).json({ message: "Lawyer created successfully", lawyer });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

export const loginUser = async (req: Request, res: Response) => {
  const err = validateLoginInput(req.body);
  if (err) return res.status(400).json({ error: err });

  const { email, password } = req.body;

  const user = await getUserByEmail(email);
  if (!user) return res.status(401).json({ error: "Invalid email or password" });

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) return res.status(401).json({ error: "Invalid email or password" });

  const token = jwt.sign(
    {
      user_id: user.user_id,
      role: user.role,
      full_name: user.full_name,
      email: user.email,
    },
    JWT_SECRET as string,
    { expiresIn: "1d" }
  );

  delete user.password;

  res.status(200).json({ message: "Login successful", token, user });
};

export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;
    if (!user_id) return res.status(400).json({ error: "User ID missing" });

    const user = await getUserById(user_id);
    if (!user) return res.status(404).json({ error: "User not found" });

    delete user.password;
    res.status(200).json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const sendForgotPasswordOtp = async (req: Request, res: Response) => {
  const { type, value } = req.body;

  if (!["email", "phone"].includes(type) || !value)
    return res.status(400).json({ error: "Invalid request" });

  const user = await getUserByEmailOrPhone(type, value);
  if (!user) return res.status(404).json({ error: "User not found" });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpExpires = new Date("2124-01-01T00:00:00.000Z");
  await updateUserOtp(user.user_id, otp, otpExpires);

  if (type === "email") await sendOtpToEmail(user.email, otp);

  return res.status(200).json({ message: `OTP sent to your ${type}` });
};

export const verifyForgotPasswordOtp = async (req: Request, res: Response) => {
  const { type, email, otp } = req.body;

  if (!["email", "phone"].includes(type) || !email || !otp)
    return res.status(400).json({ error: "Invalid request" });

  const user = await getUserByEmailOrPhone(type, email);
  if (!user) return res.status(404).json({ error: "User not found" });

  const isExpired = !user.otp || new Date(user.otp_expires) < new Date();
  if (user.otp !== otp || isExpired)
    return res.status(400).json({ error: "Invalid or expired OTP" });

  return res.status(200).json({ message: "OTP verified", user_id: user.user_id });
};

export const resetPassword = async (req: Request, res: Response) => {
  const { email, new_password } = req.body;
  if (!email || !new_password) return res.status(400).json({ error: "Missing fields" });

  const hashed = await bcrypt.hash(new_password, 10);

  const result = await pool.query(
    `UPDATE users SET password=$1, otp=NULL, otp_expires=NULL WHERE email=$2 RETURNING user_id`,
    [hashed, email]
  );

  if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });

  return res.status(200).json({ message: "Password updated successfully" });
};

// === Update profile ===
export const updateUserDetails = async (req: Request, res: Response) => {
  const user_id = req.user?.user_id;
  if (!user_id) return res.status(400).json({ error: "User ID missing" });

  const { full_name, phone } = req.body;
  const profile_image = req.file
    ? `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`
    : undefined;

  if (!full_name && !phone && !profile_image)
    return res.status(400).json({ error: "No data provided to update" });

  const updates: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (full_name) { updates.push(`full_name = $${paramIndex++}`); values.push(full_name); }
  if (phone) { updates.push(`phone = $${paramIndex++}`); values.push(phone); }
  if (profile_image) { updates.push(`profile_image = $${paramIndex++}`); values.push(profile_image); }

  values.push(user_id);

  try {
    const result = await pool.query(
      `UPDATE users SET ${updates.join(", ")} WHERE user_id = $${paramIndex} RETURNING user_id, full_name, phone, email, profile_image, role`,
      values
    );

    if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });

    return res.status(200).json({ message: "User updated successfully", user: result.rows[0] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// === Client Status Table ===
export const getClientStatusTable = async (req: Request, res: Response) => {
  try {
    const { status, language, form_type, page = 1, limit = 10 } = req.query;
    const lawyerId = req.user?.user_id;
    if (!lawyerId) return res.status(400).json({ error: "lawyerId is required" });

    const offset = (Number(page) - 1) * Number(limit);
    const clients = await getClientsByLawyer({
      lawyerId: lawyerId as string,
      status: status as "Pending" | "Active" | "Completed" | undefined,
      language: language as "English" | "Spanish" | undefined,
      form_type: form_type as string,
      limit: Number(limit),
      offset,
    });

    res.json(clients);
  } catch (err) {
    console.error("Error fetching client status:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// === Lawyers ===
export const getLawyers = async (req: Request, res: Response) => {
  try {
    const lawyerId = req.user?.user_id;
    const { page = 1, limit = 10, search = "" } = req.query;
    if (!lawyerId) return res.status(400).json({ error: "Lawyer ID missing" });

    const limitNum = Number(limit) || 10;
    const offset = (Number(page) - 1) * limitNum;

    const result = await pool.query(
      `SELECT
          u.user_id,
          u.full_name,
          u.username,
          u.email,
          u.phone,
          u.role,
          u.created_at,
          CASE WHEN EXISTS (SELECT 1 FROM call_info c WHERE c.user_id = u.user_id) THEN 'Completed' ELSE 'Pending' END AS status,
          COALESCE(
            GREATEST(
              (SELECT MAX(c.created_at) FROM call_info c WHERE c.user_id = u.user_id),
              (SELECT MAX(s.created_at) FROM assistant_sessions s WHERE s.user_id = u.user_id),
              (SELECT MAX(d.created_at) FROM document_uploads d WHERE d.user_id = u.user_id),
              (SELECT MAX(r.created_at) FROM user_responses r WHERE r.user_id = u.user_id)
            ),
            u.created_at
          ) AS last_activity
       FROM users u
       WHERE u.created_by = $1
         AND u.role = 'lawyer'
         AND (u.full_name ILIKE '%' || $2 || '%'
              OR u.email ILIKE '%' || $2 || '%'
              OR u.phone ILIKE '%' || $2 || '%')
       LIMIT $3 OFFSET $4`,
      [lawyerId, search, limitNum, offset]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching lawyers:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// === Delete Lawyer ===
export const deleteLawyer = async (req: Request, res: Response) => {
  try {
    const { lawyerId } = req.params;
    if (!lawyerId) return res.status(400).json({ error: "Lawyer ID missing" });

    await pool.query(`DELETE FROM users WHERE user_id = $1`, [lawyerId]);
    res.status(200).json({ message: "Lawyer deleted successfully" });
  } catch (error) {
    console.error("Error deleting lawyer:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// === Application Notes ===
export const createApplicationNote = async (req: Request, res: Response) => {
  try {
    const lawyerId = req.user?.user_id;
    const { clientId, note } = req.body;
    if (!lawyerId || !clientId || !note) return res.status(400).json({ error: "Missing fields" });

    const result = await pool.query(
      `INSERT INTO application_notes (lawyer_id, client_id, note) VALUES ($1, $2, $3) RETURNING *`,
      [lawyerId, clientId, note]
    );

    res.status(200).json({ message: "Application note created successfully", result: result.rows[0] });
  } catch (error) {
    console.error("Error creating note:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateNote = async (req: Request, res: Response) => {
  try {
    const lawyerId = req.user?.user_id;
    const { clientId, note, noteId } = req.body;
    if (!lawyerId || !clientId || !note || !noteId) return res.status(400).json({ error: "Missing fields" });

    const result = await pool.query(
      `UPDATE application_notes SET note=$1 WHERE id=$2 AND lawyer_id=$3 AND client_id=$4 RETURNING *`,
      [note, noteId, lawyerId, clientId]
    );

    res.status(200).json({ message: "Application note updated successfully", result: result.rows[0] });
  } catch (error) {
    console.error("Error updating note:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getNotesByClient = async (req: Request, res: Response) => {
  try {
    const lawyerId = req.user?.user_id;
    const { clientId } = req.query;
    if (!lawyerId || !clientId) return res.status(400).json({ error: "Missing fields" });

    const result = await pool.query(
      `SELECT * FROM application_notes WHERE lawyer_id=$1 AND client_id=$2`,
      [lawyerId, clientId]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching notes:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
