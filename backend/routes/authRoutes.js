const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    changePassword,
    requestPasswordReset,
    resetPassword,
    getProfile,
    updateProfile,
    uploadProfilePhoto,
    getUsers,
    createUserByStaff,
    updateUserByStaff,
    deleteUserByStaff
} = require("../controllers/authController");

const { protect, staffOnly } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);

router.put("/change-password", protect, changePassword);
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.post("/profile-photo", protect, upload.single("photo"), uploadProfilePhoto);

router.get("/users", protect, staffOnly, getUsers);
router.post("/users", protect, staffOnly, createUserByStaff);
router.put("/users/:id", protect, staffOnly, updateUserByStaff);
router.delete("/users/:id", protect, staffOnly, deleteUserByStaff);

module.exports = router;
