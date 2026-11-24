const express = require("express");
const router = express.Router();

const {
    createNotification,
    getNotifications,
    deleteNotification
} = require("../controllers/notificationController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// View notices (All authenticated users)
router.get("/", protect, getNotifications);

// Publish notice (Staff only)
router.post("/", protect, staffOnly, createNotification);

// Delete notice (Staff only)
router.delete("/:id", protect, staffOnly, deleteNotification);

module.exports = router;
