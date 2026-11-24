
const express = require("express");

const router = express.Router();

const {
    createComplaint,
    getComplaints,
    getMyComplaints,
    updateComplaint
} = require("../controllers/complaintController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// Student - create complaint
router.post("/", protect, createComplaint);

// Staff (Warden / Director / Admin) - get all complaints
router.get("/", protect, staffOnly, getComplaints);

// Student - get own complaints
router.get("/my", protect, getMyComplaints);

// Staff - update complaint status & response
router.put("/:id", protect, staffOnly, updateComplaint);

module.exports = router;