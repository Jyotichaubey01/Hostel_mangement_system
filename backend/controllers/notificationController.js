const Notification = require("../models/Notification");

// Create notification (Staff only)
const createNotification = async (req, res) => {
    try {
        const { title, message, category, priority, targetRole, expiresAt } = req.body;

        if (!title || !message) {
            return res.status(400).json({ message: "Title and message are required" });
        }

        const notification = await Notification.create({
            title,
            message,
            category: category || "General",
            priority: priority || "Normal",
            targetRole: targetRole || "all",
            author: req.user.id,
            expiresAt: expiresAt || null
        });

        res.status(201).json({
            message: "Notice published successfully",
            notification
        });
    } catch (error) {
        console.error("Create Notification Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get notifications for user based on role
const getNotifications = async (req, res) => {
    try {
        const userRole = req.user ? req.user.role : "student";

        const filter = {
            targetRole: { $in: ["all", userRole] }
        };

        const notifications = await Notification.find(filter)
            .populate("author", "name role")
            .sort({ createdAt: -1 })
            .limit(20);

        res.status(200).json({
            count: notifications.length,
            notifications
        });
    } catch (error) {
        console.error("Get Notifications Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Delete notification (Staff only)
const deleteNotification = async (req, res) => {
    try {
        await Notification.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Notice deleted successfully" });
    } catch (error) {
        console.error("Delete Notification Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    createNotification,
    getNotifications,
    deleteNotification
};
