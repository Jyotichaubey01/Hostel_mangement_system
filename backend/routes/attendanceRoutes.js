const express = require("express");
const router = express.Router();

const {
    markAttendance,
    getMyAttendance,
    getAttendanceByDate
} = require("../controllers/attendanceController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// Student check personal attendance
router.get("/my", protect, getMyAttendance);

// Staff get attendance for a date
router.get("/daily", protect, staffOnly, getAttendanceByDate);

// Staff mark attendance
router.post("/mark", protect, staffOnly, markAttendance);

module.exports = router;
