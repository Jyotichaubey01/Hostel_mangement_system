const express = require("express");
const router = express.Router();

const {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    updateLeaveStatus
} = require("../controllers/leaveController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// Student apply for leave
router.post("/", protect, applyLeave);

// Student view own leaves
router.get("/my", protect, getMyLeaves);

// Staff view all leaves
router.get("/", protect, staffOnly, getAllLeaves);

// Staff approve/reject leave
router.put("/:id/status", protect, staffOnly, updateLeaveStatus);

module.exports = router;
