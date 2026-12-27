const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const chatbotRateLimiter = require("../middleware/chatbotRateLimiter");
const {
    sendChatMessage,
    getChatHistory,
    clearChatHistory,
    submitMessageFeedback,
    escalateToWarden
} = require("../controllers/chatbotController");

router.post("/message", protect, chatbotRateLimiter, sendChatMessage);
router.get("/history", protect, getChatHistory);
router.delete("/history", protect, clearChatHistory);
router.put("/feedback/:messageId", protect, submitMessageFeedback);
router.post("/escalate", protect, chatbotRateLimiter, escalateToWarden);

module.exports = router;
