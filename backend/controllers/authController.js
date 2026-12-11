const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { logAudit } = require("../utils/auditHelper");

// Generate JWT token
const generateToken = (id, role) => {
    return jwt.sign(
        { id, role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

const formatUser = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    linkedStudent: user.linkedStudent || null,
    studentId: user.studentId || "",
    profilePhoto: user.profilePhoto || "",
    phone: user.phone || "",
    roomNumber: user.roomNumber || "",
    block: user.block || "Block A",
    course: user.course || "",
    department: user.department || "",
    year: user.year || "",
    bloodGroup: user.bloodGroup || "",
    emergencyContact: user.emergencyContact || "",
    parentName: user.parentName || "",
    parentPhone: user.parentPhone || "",
    parentEmail: user.parentEmail || "",
    status: user.status || "active",
    admissionDate: user.admissionDate,
    dischargeDate: user.dischargeDate,
    roomHistory: user.roomHistory || []
});

// =========================
// REGISTER USER
// =========================
const registerUser = async (req, res) => {
    try {
        const { name, email, password, role, studentId, phone, course, department, year, parentName, parentPhone, linkedStudentEmail } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Please provide name, email and password" });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters long" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const allowedRoles = ["student", "warden", "director", "parent"];
        const userRole = allowedRoles.includes(role) ? role : "student";

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({ message: "An account with this email already exists" });
        }

        let linkedStudentId = null;
        if (userRole === "parent" && linkedStudentEmail) {
            const studentUser = await User.findOne({ email: linkedStudentEmail.trim().toLowerCase(), role: "student" });
            if (!studentUser) {
                return res.status(404).json({ message: "No student found with that email to link parent account." });
            }
            linkedStudentId = studentUser._id;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: userRole,
            linkedStudent: linkedStudentId,
            studentId: studentId || (userRole === "student" ? `HST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : ""),
            phone: phone || "",
            course: course || (userRole === "student" ? "B.Tech" : ""),
            department: department || (userRole === "student" ? "Computer Science" : "Hostel Administration"),
            year: year || (userRole === "student" ? "1st Year" : ""),
            parentName: parentName || "",
            parentPhone: parentPhone || ""
        });

        await logAudit({
            actor: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "USER_REGISTERED",
            category: "AUTH",
            details: `Registered new ${user.role} account`,
            ipAddress: req.ip
        });

        res.status(201).json({
            message: "User registered successfully",
            user: formatUser(user),
            token: generateToken(user._id, user.role)
        });
    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ message: "Server error during registration", error: error.message });
    }
};

// =========================
// LOGIN USER
// =========================
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Please provide email and password" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.status === "inactive") {
            return res.status(403).json({ message: "This account is inactive/discharged. Contact Hostel Administration." });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        await logAudit({
            actor: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "USER_LOGIN",
            category: "AUTH",
            details: "Successful login",
            ipAddress: req.ip
        });

        res.status(200).json({
            message: "Login successful",
            user: formatUser(user),
            token: generateToken(user._id, user.role)
        });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "Server error during login", error: error.message });
    }
};

// =========================
// CHANGE PASSWORD
// =========================
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword || newPassword.length < 6) {
            return res.status(400).json({ message: "Provide current password and new password (min 6 characters)" });
        }

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const valid = await bcrypt.compare(currentPassword, user.password);
        if (!valid) return res.status(401).json({ message: "Current password is incorrect" });

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        await logAudit({
            actor: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "PASSWORD_CHANGED",
            category: "AUTH",
            details: "User updated password",
            ipAddress: req.ip
        });

        res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// =========================
// FORGOT & RESET PASSWORD
// =========================
const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required" });

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({ message: "No account found with that email" });
        }

        const resetToken = crypto.randomBytes(16).toString("hex");
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 mins
        await user.save();

        await logAudit({
            actor: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "PASSWORD_RESET_REQUESTED",
            category: "AUTH",
            details: "Password reset token generated",
            ipAddress: req.ip
        });

        // Note: No email SMTP configured; return reset token directly in dev/local response
        res.status(200).json({
            message: "Password reset token generated (valid for 30 minutes). Email service is not configured; use this reset code:",
            resetToken
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { email, resetToken, newPassword } = req.body;
        if (!email || !resetToken || !newPassword || newPassword.length < 6) {
            return res.status(400).json({ message: "Email, reset code, and new password (min 6 chars) are required" });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
            resetPasswordToken: resetToken,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired reset code" });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        await logAudit({
            actor: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "PASSWORD_RESET_COMPLETED",
            category: "AUTH",
            details: "Password reset completed",
            ipAddress: req.ip
        });

        res.status(200).json({ message: "Password has been reset. You can now log in." });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// =========================
// PROFILE & PHOTO UPLOAD
// =========================
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { name, phone, emergencyContact, bloodGroup, course, department, year, parentName, parentPhone, parentEmail } = req.body;

        const updated = await User.findByIdAndUpdate(
            req.user.id,
            {
                ...(name && { name: name.trim() }),
                ...(phone !== undefined && { phone }),
                ...(emergencyContact !== undefined && { emergencyContact }),
                ...(bloodGroup !== undefined && { bloodGroup }),
                ...(course !== undefined && { course }),
                ...(department !== undefined && { department }),
                ...(year !== undefined && { year }),
                ...(parentName !== undefined && { parentName }),
                ...(parentPhone !== undefined && { parentPhone }),
                ...(parentEmail !== undefined && { parentEmail })
            },
            { new: true }
        ).select("-password");

        if (!updated) return res.status(404).json({ message: "User not found" });

        res.status(200).json({ message: "Profile updated successfully", user: updated });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const uploadProfilePhoto = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Please select an image file (JPG, PNG, WEBP, max 3MB)" });
        }
        const photoUrl = `/uploads/${req.file.filename}`;
        const updated = await User.findByIdAndUpdate(
            req.user.id,
            { profilePhoto: photoUrl },
            { new: true }
        ).select("-password");

        res.status(200).json({
            message: "Profile photo updated successfully",
            profilePhoto: photoUrl,
            user: updated
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// =========================
// STAFF: USER MANAGEMENT
// =========================
const getUsers = async (req, res) => {
    try {
        const { role, course, year, status, search } = req.query;
        const filter = {};
        if (role) filter.role = role;
        if (course) filter.course = course;
        if (year) filter.year = year;
        if (status) filter.status = status;
        if (search) {
            const regex = new RegExp(search, "i");
            filter.$or = [{ name: regex }, { studentId: regex }, { email: regex }, { roomNumber: regex }];
        }
        const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
        res.status(200).json({ count: users.length, users });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const createUserByStaff = async (req, res) => {
    try {
        const {
            name, email, password, role, studentId, phone, roomNumber, block,
            course, department, year, bloodGroup, emergencyContact, parentName, parentPhone, parentEmail, linkedStudentId
        } = req.body;

        if (!name || !email) {
            return res.status(400).json({ message: "Name and email are required" });
        }

        const targetRole = role || "student";
        if (!["student", "warden", "parent"].includes(targetRole)) {
            return res.status(400).json({ message: "Role must be student, warden, or parent" });
        }

        if (targetRole === "warden" && !["director", "admin"].includes(req.user.role)) {
            return res.status(403).json({ message: "Only Director can create warden accounts" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(400).json({ message: "A user with this email already exists" });
        }

        const defaultPw = targetRole === "warden" ? "Warden@123" : targetRole === "parent" ? "Parent@123" : "Student@123";
        const rawPassword = password && password.length >= 6 ? password : defaultPw;
        const hashedPassword = await bcrypt.hash(rawPassword, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: targetRole,
            linkedStudent: linkedStudentId || null,
            studentId: studentId || (targetRole === "student" ? `HST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : ""),
            phone: phone || "",
            roomNumber: roomNumber || "",
            block: block || "Block A",
            course: course || (targetRole === "student" ? "B.Tech" : ""),
            department: department || (targetRole === "student" ? "Computer Science" : "Hostel Administration"),
            year: year || (targetRole === "student" ? "1st Year" : ""),
            bloodGroup: bloodGroup || "O+",
            emergencyContact: emergencyContact || "",
            parentName: parentName || "",
            parentPhone: parentPhone || "",
            parentEmail: parentEmail || ""
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "STAFF_CREATED_USER",
            category: "USER",
            details: `Created ${targetRole}: ${user.email}`,
            ipAddress: req.ip
        });

        res.status(201).json({
            message: `${targetRole} record created successfully`,
            user: formatUser(user)
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateUserByStaff = async (req, res) => {
    try {
        const { id } = req.params;
        const targetUser = await User.findById(id);
        if (!targetUser) return res.status(404).json({ message: "User not found" });

        if (targetUser.role === "warden" && !["director", "admin"].includes(req.user.role)) {
            return res.status(403).json({ message: "Only Director can update warden records" });
        }

        const fields = [
            "name", "phone", "studentId", "roomNumber", "block", "course",
            "department", "year", "bloodGroup", "emergencyContact",
            "parentName", "parentPhone", "parentEmail", "status"
        ];
        fields.forEach(f => {
            if (req.body[f] !== undefined) {
                targetUser[f] = f === "name" ? req.body[f].trim() : req.body[f];
            }
        });
        if (req.body.status === "inactive" && !targetUser.dischargeDate) {
            targetUser.dischargeDate = new Date();
        } else if (req.body.status === "active") {
            targetUser.dischargeDate = null;
        }

        await targetUser.save();

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "STAFF_UPDATED_USER",
            category: "USER",
            details: `Updated user ${targetUser.email}`,
            ipAddress: req.ip
        });

        res.status(200).json({ message: "Record updated successfully", user: formatUser(targetUser) });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const deleteUserByStaff = async (req, res) => {
    try {
        const { id } = req.params;
        const targetUser = await User.findById(id);
        if (!targetUser) return res.status(404).json({ message: "User not found" });

        if (targetUser.role === "warden" && !["director", "admin"].includes(req.user.role)) {
            return res.status(403).json({ message: "Only Director can remove warden records" });
        }
        if (targetUser.role === "director") {
            return res.status(403).json({ message: "Cannot delete a Director account" });
        }

        await User.findByIdAndDelete(id);

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "STAFF_DELETED_USER",
            category: "USER",
            details: `Deleted ${targetUser.role}: ${targetUser.email}`,
            ipAddress: req.ip
        });

        res.status(200).json({ message: "User record deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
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
};
