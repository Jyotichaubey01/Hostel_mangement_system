const express = require("express");
const router = express.Router();
const AuditLog = require("../models/AuditLog");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/", protect, authorize("director", "admin"), async (req, res) => {
    try {
        const { category, limit = 50 } = req.query;
        const filter = category ? { category } : {};
        const logs = await AuditLog.find(filter)
            .populate("actor", "name email role")
            .sort({ createdAt: -1 })
            .limit(Math.min(200, Number(limit) || 50));

        res.status(200).json({ count: logs.length, logs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
