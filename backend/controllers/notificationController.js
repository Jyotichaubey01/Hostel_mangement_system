const Notification = require("../models/Notification");

// Create notification (Staff only)
const createNotification = async (req, res) => {
    try {
        const { title, message, category, priority, targetRole, recipient, expiresAt } = req.body;
        if (!title || !message) {
            return res.status(400).json({ message: "Title and message are required" });
        }

        const notification = await Notification.create({
            title,
            message,
            category: category || "General",
            priority: priority || "Normal",
            targetRole: targetRole || "all",
            recipient: recipient || null,
            author: req.user.id,
            expiresAt: expiresAt || null
        });

        res.status(201).json({ message: "Notice published successfully", notification });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get notifications for user based on role & recipient
const getNotifications = async (req, res) => {
    try {
        const userRole = req.user ? req.user.role : "student";
        const userId = req.user.id;

        const filter = ["warden", "director", "admin"].includes(userRole)
            ? {}
            : {
                  $or: [
                      { targetRole: { $in: ["all", userRole] }, recipient: null },
                      { recipient: userId }
                  ]
              };

        const raw = await Notification.find(filter)
            .populate("author", "name role")
            .sort({ createdAt: -1 })
            .limit(40);

        const notifications = raw.map(n => ({
            ...n.toObject(),
            isRead: n.readBy.some(id => id.toString() === userId)
        }));

        const unreadCount = notifications.filter(n => !n.isRead).length;

        res.status(200).json({ count: notifications.length, unreadCount, notifications });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const markAsRead = async (req, res) => {
    try {
        await Notification.findByIdAndUpdate(req.params.id, {
            $addToSet: { readBy: req.user.id }
        });
        res.status(200).json({ message: "Marked as read" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { $or: [{ targetRole: { $in: ["all", req.user.role] }, recipient: null }, { recipient: req.user.id }] },
            { $addToSet: { readBy: req.user.id } }
        );
        res.status(200).json({ message: "All notifications marked as read" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Delete notification (Staff only)
const deleteNotification = async (req, res) => {
    try {
        await Notification.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Notice deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    createNotification,
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};
