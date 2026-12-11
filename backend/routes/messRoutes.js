const express = require("express");
const router = express.Router();

const {
    getWeeklyMenu,
    updateMenuDay,
    submitMessFeedback,
    addMessExpense,
    getMessReports
} = require("../controllers/messController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

router.get("/", protect, getWeeklyMenu);
router.put("/:day", protect, staffOnly, updateMenuDay);
router.post("/feedback", protect, submitMessFeedback);
router.post("/expense", protect, staffOnly, addMessExpense);
router.get("/reports", protect, staffOnly, getMessReports);

module.exports = router;
