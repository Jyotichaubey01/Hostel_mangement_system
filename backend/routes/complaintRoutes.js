const express = require("express");
const router = express.Router();

const {
    createComplaint,
    getComplaints,
    getMyComplaints,
    updateComplaint,
    submitComplaintFeedback,
    getComplaintAnalytics
} = require("../controllers/complaintController");

const { protect, staffOnly } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.post("/", protect, upload.single("image"), createComplaint);
router.get("/", protect, staffOnly, getComplaints);
router.get("/analytics", protect, staffOnly, getComplaintAnalytics);
router.get("/my", protect, getMyComplaints);
router.put("/:id", protect, staffOnly, updateComplaint);
router.put("/:id/feedback", protect, submitComplaintFeedback);

module.exports = router;
