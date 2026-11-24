const Leave = require("../models/Leave");

// Apply for leave (Student)
const applyLeave = async (req, res) => {
    try {
        const { leaveType, fromDate, toDate, destination, reason, emergencyContact } = req.body;

        if (!fromDate || !toDate || !destination || !reason || !emergencyContact) {
            return res.status(400).json({
                message: "Please fill all required leave details"
            });
        }

        const leave = await Leave.create({
            student: req.user.id,
            leaveType: leaveType || "Home Visit",
            fromDate,
            toDate,
            destination,
            reason,
            emergencyContact,
            status: "pending"
        });

        res.status(201).json({
            message: "Leave application submitted successfully",
            leave
        });
    } catch (error) {
        console.error("Apply Leave Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get current student's leaves
const getMyLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find({ student: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({
            count: leaves.length,
            leaves
        });
    } catch (error) {
        console.error("Get My Leaves Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get all leaves (Staff: Warden / Admin / Director)
const getAllLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find()
            .populate("student", "name email studentId roomNumber block phone")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: leaves.length,
            leaves
        });
    } catch (error) {
        console.error("Get All Leaves Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Update leave status (Approve / Reject)
const updateLeaveStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be approved or rejected" });
        }

        const leave = await Leave.findById(id);
        if (!leave) {
            return res.status(404).json({ message: "Leave record not found" });
        }

        leave.status = status;
        leave.remarks = remarks || (status === "approved" ? "Approved by Warden" : "Rejected");
        leave.reviewedBy = req.user.id;
        await leave.save();

        res.status(200).json({
            message: `Leave application ${status} successfully`,
            leave
        });
    } catch (error) {
        console.error("Update Leave Status Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    updateLeaveStatus
};
