const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const {
    getMyFaceStatus,
    registerFace,
    deleteFaceProfile,
    verifyAndRecordEntryExit,
    submitManualFallback,
    getHostelEntryExitLogs,
    getDirectorEntryExitAnalytics
} = require("../controllers/faceController");

const { protect, staffOnly, authorize } = require("../middleware/authMiddleware");

const faceScanLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 30,
    message: { message: "Too many face scan attempts. Please wait a few minutes." }
});

router.get("/status", protect, getMyFaceStatus);
router.post("/register", protect, registerFace);
router.delete("/profile", protect, deleteFaceProfile);
router.post("/verify-and-record", protect, faceScanLimiter, verifyAndRecordEntryExit);
router.post("/manual-fallback", protect, submitManualFallback);
router.get("/logs", protect, staffOnly, getHostelEntryExitLogs);
router.get("/director-analytics", protect, authorize("director", "admin"), getDirectorEntryExitAnalytics);

module.exports = router;
