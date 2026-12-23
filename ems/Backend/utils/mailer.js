// Backend/utils/mailer.js
// Sends email through SMTP when SMTP_HOST is configured. Without it, emails are
// skipped (and logged outside production) so the app keeps working in development.
import nodemailer from "nodemailer";

let transporter = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST);

/**
 * Send an email. Never throws: returns true when sent, false otherwise.
 */
export async function sendMail({ to, subject, text, html }) {
  if (!to) return false;
  const tx = getTransporter();
  if (!tx) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email not sent: SMTP not configured] to=${to} subject="${subject}"\n${text}`);
    }
    return false;
  }
  try {
    await tx.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("sendMail error:", err.message);
    return false;
  }
}
