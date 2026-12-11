const express = require("express");
const router = express.Router();

const {
    markAttendance,
    qrCheckIn,
    getMyAttendance,
    getAttendanceByDate,
    getAttendanceSummary
} = require("../controllers/attendanceController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

router.get("/my", protect, getMyAttendance);
router.post("/qr-checkin", protect, qrCheckIn);
router.get("/daily", protect, staffOnly, getAttendanceByDate);
router.get("/summary", protect, staffOnly, getAttendanceSummary);
router.post("/mark", protect, staffOnly, markAttendance);

module.exports = router;
