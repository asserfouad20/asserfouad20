// Backend/controllers/notificationController.js
import Notification from "../models/Notification.js";
import { isValidId } from "../utils/validate.js";

// GET /api/notification  → latest 30 for the signed-in user + unread count
export const getNotifications = async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);
    return res.status(200).json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("getNotifications error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// PUT /api/notification/:id/read
export const markRead = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ success: false, error: "Invalid notification ID" });
  }
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!n) return res.status(404).json({ success: false, error: "Notification not found" });
    return res.status(200).json({ success: true, notification: n });
  } catch (error) {
    console.error("markRead error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// PUT /api/notification/read-all
export const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("markAllRead error:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};
