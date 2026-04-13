import nodemailer from "nodemailer";
import { clientCreatedTemplate } from "../email-templates/auth";
import {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
} from "../config/env";

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE, // true = 465, false = 587
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

export const sendClientCreatedEmail = async ({
  to,
  clientName,
  clientEmail,
  lawyerName,
  password,
}: {
  to: string;
  clientName: string;
  clientEmail: string;
  lawyerName: string;
  password: string;
}) => {
  await transporter.sendMail({
    from: `"Client Portal" <${SMTP_USER}>`,
    to,
    subject: "Your Client Portal Access",
    html: clientCreatedTemplate({
      clientName,
      clientEmail,
      lawyerName,
      password,
    }),
  });
};

export const sendOtpToEmail = async (to: string, otp: string) => {
  const html = `
    <p>Hello,</p>
    <p>Your OTP for password reset is: <strong>${otp}</strong></p>
    <p>This code will expire in 10 minutes.</p>
  `;

  await transporter.sendMail({
    from: `"Client Portal" <${SMTP_USER}>`,
    to,
    subject: "Reset Password OTP",
    html,
  });
};
