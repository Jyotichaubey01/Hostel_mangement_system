const express = require("express");
const router = express.Router();

const {
    getMyVisitCycles,
    getAllVisitCycles,
    verifyVisitCycleQR,
    getVisitCycleAnalytics
} = require("../controllers/visitCycleController");

const { protect, staffOnly, authorize } = require("../middleware/authMiddleware");

router.get("/my", protect, getMyVisitCycles);
router.get("/analytics", protect, authorize("director", "admin"), getVisitCycleAnalytics);
router.get("/verify/:cycleId", protect, verifyVisitCycleQR);
router.get("/", protect, staffOnly, getAllVisitCycles);

module.exports = router;
