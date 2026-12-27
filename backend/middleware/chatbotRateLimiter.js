const rateLimit = require("express-rate-limit");

const chatbotRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many messages sent to StayWise Assistant. Please wait a couple of minutes before trying again."
    }
});

module.exports = chatbotRateLimiter;
