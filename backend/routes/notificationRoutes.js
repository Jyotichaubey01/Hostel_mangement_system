const express = require("express");
const router = express.Router();

const {
    createNotification,
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} = require("../controllers/notificationController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

router.get("/", protect, getNotifications);
router.put("/read-all", protect, markAllAsRead);
router.put("/:id/read", protect, markAsRead);
router.post("/", protect, staffOnly, createNotification);
router.delete("/:id", protect, staffOnly, deleteNotification);

module.exports = router;
