// Backend/utils/notify.js
// In-app (and optional email) notifications. Failures are logged and swallowed
// so a notification problem never breaks the action that triggered it.
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { sendMail } from "./mailer.js";

export async function notifyUsers(userIds, { title, message = "", type = "system", link = "" }, { email = false } = {}) {
  try {
    const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, title, message, type, link })));
    if (email) {
      const users = await User.find({ _id: { $in: ids } }).select("email");
      await Promise.all(
        users.map((u) => sendMail({ to: u.email, subject: title, text: message }))
      );
    }
  } catch (err) {
    console.error("notifyUsers error:", err.message);
  }
}

export async function notifyAdmins(payload, options) {
  try {
    const admins = await User.find({ role: "admin" }).select("_id");
    await notifyUsers(admins.map((a) => a._id), payload, options);
  } catch (err) {
    console.error("notifyAdmins error:", err.message);
  }
}
