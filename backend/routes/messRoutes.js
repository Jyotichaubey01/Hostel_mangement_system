const express = require("express");
const router = express.Router();

const {
    getWeeklyMenu,
    updateMenuDay
} = require("../controllers/messController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// View weekly menu (All users)
router.get("/", protect, getWeeklyMenu);

// Update daily menu (Staff only)
router.put("/:day", protect, staffOnly, updateMenuDay);

module.exports = router;
