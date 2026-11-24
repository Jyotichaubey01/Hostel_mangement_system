const Visitor = require("../models/Visitor");

// Log a visitor entry
const logVisitor = async (req, res) => {
    try {
        const { studentId, visitorName, relationship, contactNumber, idProofType, idProofNumber, inTime, purpose } = req.body;

        if (!visitorName || !contactNumber || !purpose) {
            return res.status(400).json({
                message: "Please provide visitor name, contact number and purpose"
            });
        }

        // Target student: either from req.body (staff logging) or current user (student pre-registering)
        const targetStudent = studentId || req.user.id;

        const visitor = await Visitor.create({
            student: targetStudent,
            visitorName,
            relationship: relationship || "Parent",
            contactNumber,
            idProofType: idProofType || "Govt ID",
            idProofNumber: idProofNumber || "",
            inTime: inTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            purpose,
            status: "Inside"
        });

        res.status(201).json({
            message: "Visitor entry logged successfully",
            visitor
        });
    } catch (error) {
        console.error("Log Visitor Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get current student's visitors
const getMyVisitors = async (req, res) => {
    try {
        const visitors = await Visitor.find({ student: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({ count: visitors.length, visitors });
    } catch (error) {
        console.error("Get My Visitors Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get all visitors (Staff)
const getAllVisitors = async (req, res) => {
    try {
        const visitors = await Visitor.find()
            .populate("student", "name email studentId roomNumber block phone")
            .sort({ createdAt: -1 });
        res.status(200).json({ count: visitors.length, visitors });
    } catch (error) {
        console.error("Get All Visitors Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Check out visitor
const checkoutVisitor = async (req, res) => {
    try {
        const visitor = await Visitor.findById(req.params.id);
        if (!visitor) {
            return res.status(404).json({ message: "Visitor record not found" });
        }

        visitor.status = "Checked Out";
        visitor.outTime = req.body.outTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        await visitor.save();

        res.status(200).json({
            message: "Visitor checked out successfully",
            visitor
        });
    } catch (error) {
        console.error("Checkout Visitor Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    logVisitor,
    getMyVisitors,
    getAllVisitors,
    checkoutVisitor
};
