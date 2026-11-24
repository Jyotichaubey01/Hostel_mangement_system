

const express = require("express");

const router = express.Router();

const {
    createFee,
    getFees,
    getStudentFees,
    getMyFees,
    payFee
} = require("../controllers/feeController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// Get all fees — Staff only
router.get("/", protect, staffOnly, getFees);

// Get current logged-in student's own fees
router.get("/my", protect, getMyFees);

// Create a fee — Staff only
router.post("/", protect, staffOnly, createFee);

// Get fees for a particular student
router.get("/student/:studentId", protect, getStudentFees);

// Mark fee as paid
router.put("/:id/pay", protect, payFee);

module.exports = router;