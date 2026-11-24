const express = require("express");
const router = express.Router();

const {
    logVisitor,
    getMyVisitors,
    getAllVisitors,
    checkoutVisitor
} = require("../controllers/visitorController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

// Student pre-register or log visitor
router.post("/", protect, logVisitor);

// Student view own visitors
router.get("/my", protect, getMyVisitors);

// Staff view all visitors
router.get("/", protect, staffOnly, getAllVisitors);

// Staff or student checkout visitor
router.put("/:id/checkout", protect, checkoutVisitor);

module.exports = router;
