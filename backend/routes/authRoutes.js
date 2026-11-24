const express = require("express");

const router = express.Router();

// Controllers
const {
    registerUser,
    loginUser,
    getProfile,
    updateProfile
} = require("../controllers/authController");

// Authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// User Profile (for student ID card and details)
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

module.exports = router;