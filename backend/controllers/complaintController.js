


const Complaint = require("../models/Complaint");

// ==========================================
// CREATE COMPLAINT (STUDENT)
// ==========================================
const createComplaint = async (req, res) => {
    try {
        const { title, description, category, priority, roomNumber } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                message: "Please provide title and description"
            });
        }

        const complaint = await Complaint.create({
            student: req.user.id,
            title,
            description,
            category: category || "Other",
            priority: priority || "Medium",
            roomNumber: roomNumber || ""
        });

        res.status(201).json({
            message: "Complaint registered successfully",
            complaint
        });
    } catch (error) {
        console.error("Create Complaint Error:", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// GET ALL COMPLAINTS - STAFF (WARDEN / DIRECTOR)
// ==========================================
const getComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find()
            .populate("student", "name email studentId roomNumber block phone")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: complaints.length,
            complaints
        });
    } catch (error) {
        console.error("Get Complaints Error:", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// GET STUDENT'S OWN COMPLAINTS
// ==========================================
const getMyComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find({
            student: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            count: complaints.length,
            complaints
        });
    } catch (error) {
        console.error("Get My Complaints Error:", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// UPDATE COMPLAINT STATUS & RESPONSE - STAFF
// ==========================================
const updateComplaint = async (req, res) => {
    try {
        const { status, adminResponse } = req.body;

        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({
                message: "Complaint not found"
            });
        }

        if (status) {
            complaint.status = status;
        }

        if (adminResponse !== undefined) {
            complaint.adminResponse = adminResponse;
        }

        await complaint.save();

        res.status(200).json({
            message: "Complaint updated successfully",
            complaint
        });
    } catch (error) {
        console.error("Update Complaint Error:", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Export functions
module.exports = {
    createComplaint,
    getComplaints,
    getMyComplaints,
    updateComplaint
};