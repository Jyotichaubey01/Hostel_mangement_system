const Leave = require("../models/Leave");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");

// Apply for leave (Student)
const applyLeave = async (req, res) => {
    try {
        const { leaveType, fromDate, toDate, destination, reason, emergencyContact, parentContact } = req.body;

        if (!fromDate || !toDate || !destination || !reason || !emergencyContact) {
            return res.status(400).json({ message: "Please fill all required leave details" });
        }

        const leave = await Leave.create({
            student: req.user.id,
            leaveType: leaveType || "Home Visit",
            fromDate,
            toDate,
            destination,
            reason,
            emergencyContact,
            parentContact: parentContact || emergencyContact,
            status: "pending"
        });

        res.status(201).json({ message: "Leave application submitted successfully", leave });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get current student's leaves
const getMyLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find({ student: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({ count: leaves.length, leaves });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get all leaves (Staff)
const getAllLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find()
            .populate("student", "name email studentId roomNumber block phone parentPhone")
            .sort({ createdAt: -1 });
        res.status(200).json({ count: leaves.length, leaves });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Update leave status (Approve / Reject) + Generate Gate Pass ID
const updateLeaveStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be approved or rejected" });
        }

        const leave = await Leave.findById(id);
        if (!leave) return res.status(404).json({ message: "Leave record not found" });

        leave.status = status;
        leave.remarks = remarks || (status === "approved" ? "Approved by Warden" : "Rejected");
        leave.reviewedBy = req.user.id;
        if (status === "approved" && !leave.gatePassId) {
            leave.gatePassId = `GP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        }
        await leave.save();

        await sendInAppNotification({
            title: `Leave Application ${status === "approved" ? "Approved" : "Rejected"}`,
            message: status === "approved"
                ? `Your leave to ${leave.destination} is approved. Gate Pass ID: ${leave.gatePassId}`
                : `Your leave request to ${leave.destination} was rejected. ${leave.remarks}`,
            category: "Leave",
            priority: "Important",
            targetRole: "student",
            recipient: leave.student,
            author: req.user.id
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: `LEAVE_${status.toUpperCase()}`,
            category: "LEAVE",
            details: `${status} leave ${leave._id} (${leave.gatePassId || "no gate pass"})`,
            ipAddress: req.ip
        });

        res.status(200).json({ message: `Leave application ${status} successfully`, leave });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Verify Gate Pass Exit / Return (Staff only)
const verifyGatePass = async (req, res) => {
    try {
        const { id } = req.params;
        const { action } = req.body; // 'exit' | 'return'
        const leave = await Leave.findById(id);
        if (!leave) return res.status(404).json({ message: "Leave / Gate Pass not found" });
        if (leave.status !== "approved") {
            return res.status(400).json({ message: "Only approved leave requests have valid gate passes" });
        }

        if (action === "exit") {
            leave.exitTime = new Date();
        } else if (action === "return") {
            leave.returnTime = new Date();
            leave.returnConfirmed = true;
        } else {
            return res.status(400).json({ message: "Action must be 'exit' or 'return'" });
        }
        leave.verifiedBy = req.user.id;
        await leave.save();

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: `GATEPASS_${action.toUpperCase()}`,
            category: "LEAVE",
            details: `Gate pass ${leave.gatePassId} marked ${action}`,
            ipAddress: req.ip
        });

        res.status(200).json({ message: `Gate pass ${action} recorded successfully`, leave });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    updateLeaveStatus,
    verifyGatePass
};
