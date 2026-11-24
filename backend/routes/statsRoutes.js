const express = require("express");
const router = express.Router();

const { getDashboardStats } = require("../controllers/statsController");
const { protect, staffOnly } = require("../middleware/authMiddleware");

// Staff (Admin, Warden, Director) view aggregate dashboard metrics & chart data
router.get("/dashboard", protect, staffOnly, getDashboardStats);

module.exports = router;
