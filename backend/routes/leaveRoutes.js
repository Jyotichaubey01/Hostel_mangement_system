const express = require("express");
const router = express.Router();

const {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    updateLeaveStatus,
    verifyGatePass
} = require("../controllers/leaveController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

router.post("/", protect, applyLeave);
router.get("/my", protect, getMyLeaves);
router.get("/", protect, staffOnly, getAllLeaves);
router.put("/:id/status", protect, staffOnly, updateLeaveStatus);
router.put("/:id/gatepass", protect, staffOnly, verifyGatePass);

module.exports = router;
