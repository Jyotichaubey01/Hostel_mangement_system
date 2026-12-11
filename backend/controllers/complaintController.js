const Complaint = require("../models/Complaint");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");

// CREATE COMPLAINT (STUDENT)
const createComplaint = async (req, res) => {
    try {
        const { title, description, category, priority, roomNumber } = req.body;
        if (!title || !description) {
            return res.status(400).json({ message: "Please provide title and description" });
        }

        const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

        const complaint = await Complaint.create({
            student: req.user.id,
            title,
            description,
            category: category || "Other",
            priority: priority || "Medium",
            roomNumber: roomNumber || "",
            imageUrl
        });

        res.status(201).json({ message: "Complaint registered successfully", complaint });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET ALL COMPLAINTS - STAFF
const getComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find()
            .populate("student", "name email studentId roomNumber block phone")
            .populate("assignedTo", "name email role")
            .sort({ createdAt: -1 });
        res.status(200).json({ count: complaints.length, complaints });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET STUDENT'S OWN COMPLAINTS
const getMyComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({ student: req.user.id })
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 });
        res.status(200).json({ count: complaints.length, complaints });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// UPDATE COMPLAINT STATUS & RESPONSE - STAFF
const updateComplaint = async (req, res) => {
    try {
        const { status, adminResponse, assignedTo } = req.body;
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });

        if (status) {
            complaint.status = status;
            if (status === "resolved" && !complaint.resolvedAt) {
                complaint.resolvedAt = new Date();
            }
        }
        if (adminResponse !== undefined) complaint.adminResponse = adminResponse;
        if (assignedTo !== undefined) complaint.assignedTo = assignedTo || null;

        await complaint.save();

        await sendInAppNotification({
            title: `Complaint ${complaint.trackingId || ""} Updated`,
            message: `Status changed to ${complaint.status}. ${complaint.adminResponse ? `Note: ${complaint.adminResponse}` : ""}`,
            category: "Complaint",
            priority: "Normal",
            targetRole: "student",
            recipient: complaint.student,
            author: req.user.id
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "COMPLAINT_UPDATED",
            category: "COMPLAINT",
            details: `Updated complaint ${complaint.trackingId || complaint._id} to ${complaint.status}`,
            ipAddress: req.ip
        });

        res.status(200).json({ message: "Complaint updated successfully", complaint });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// STUDENT FEEDBACK AFTER RESOLUTION
const submitComplaintFeedback = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) return res.status(404).json({ message: "Complaint not found" });

        if (complaint.student.toString() !== req.user.id) {
            return res.status(403).json({ message: "Access denied" });
        }
        if (complaint.status !== "resolved") {
            return res.status(400).json({ message: "Feedback can only be submitted for resolved complaints" });
        }

        complaint.studentFeedback = {
            rating: Math.min(5, Math.max(1, Number(rating) || 5)),
            comment: comment || ""
        };
        await complaint.save();

        res.status(200).json({ message: "Thank you for your feedback!", complaint });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// COMPLAINT ANALYTICS (STAFF)
const getComplaintAnalytics = async (req, res) => {
    try {
        const complaints = await Complaint.find();
        const resolved = complaints.filter(c => c.status === "resolved" && c.resolvedAt);
        let avgResolutionHours = 0;
        if (resolved.length > 0) {
            const totalHours = resolved.reduce((sum, c) => {
                return sum + (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
            }, 0);
            avgResolutionHours = Number((totalHours / resolved.length).toFixed(1));
        }

        res.status(200).json({
            total: complaints.length,
            pending: complaints.filter(c => c.status === "pending").length,
            inProgress: complaints.filter(c => c.status === "in-progress").length,
            resolved: complaints.filter(c => c.status === "resolved").length,
            avgResolutionHours
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    createComplaint,
    getComplaints,
    getMyComplaints,
    updateComplaint,
    submitComplaintFeedback,
    getComplaintAnalytics
};
