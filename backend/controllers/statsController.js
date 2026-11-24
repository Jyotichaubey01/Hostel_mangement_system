const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Fee = require("../models/Fee");
const Leave = require("../models/Leave");
const Visitor = require("../models/Visitor");
const Attendance = require("../models/Attendance");

const getDashboardStats = async (req, res) => {
    try {
        const [
            totalStudents,
            totalWardens,
            rooms,
            complaints,
            fees,
            leaves,
            visitors
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),
            User.countDocuments({ role: "warden" }),
            Room.find(),
            Complaint.find(),
            Fee.find(),
            Leave.find(),
            Visitor.find()
        ]);

        // Room calculation
        const totalRooms = rooms.length;
        let totalCapacity = 0;
        let totalOccupiedBeds = 0;

        rooms.forEach(r => {
            totalCapacity += r.capacity || 0;
            totalOccupiedBeds += (r.occupants ? r.occupants.length : (r.occupiedBeds || 0));
        });

        const occupiedRooms = rooms.filter(r => (r.occupants && r.occupants.length >= r.capacity)).length;
        const availableRooms = totalRooms - occupiedRooms;
        const availableBeds = Math.max(0, totalCapacity - totalOccupiedBeds);
        const occupancyRate = totalCapacity > 0 ? Math.round((totalOccupiedBeds / totalCapacity) * 100) : 0;

        // Complaint calculation
        const totalComplaints = complaints.length;
        const pendingComplaints = complaints.filter(c => c.status === "pending").length;
        const inProgressComplaints = complaints.filter(c => c.status === "in-progress").length;
        const resolvedComplaints = complaints.filter(c => c.status === "resolved").length;

        // Complaint by category breakdown
        const categoryMap = {};
        complaints.forEach(c => {
            const cat = c.category || "Other";
            categoryMap[cat] = (categoryMap[cat] || 0) + 1;
        });

        // Fee stats
        const totalFeeAmount = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
        const collectedFeeAmount = fees.filter(f => f.status === "paid").reduce((sum, f) => sum + (f.amount || 0), 0);
        const pendingFeeAmount = totalFeeAmount - collectedFeeAmount;

        // Leave stats
        const pendingLeaves = leaves.filter(l => l.status === "pending").length;
        const approvedLeaves = leaves.filter(l => l.status === "approved").length;

        // Visitor stats
        const visitorsInside = visitors.filter(v => v.status === "Inside").length;

        res.status(200).json({
            rooms: {
                totalRooms,
                occupiedRooms,
                availableRooms,
                totalCapacity,
                totalOccupiedBeds,
                availableBeds,
                occupancyRate
            },
            users: {
                totalStudents,
                totalWardens
            },
            complaints: {
                total: totalComplaints,
                pending: pendingComplaints,
                inProgress: inProgressComplaints,
                resolved: resolvedComplaints,
                byCategory: categoryMap
            },
            fees: {
                totalAmount: totalFeeAmount,
                collectedAmount: collectedFeeAmount,
                pendingAmount: pendingFeeAmount,
                collectionRate: totalFeeAmount > 0 ? Math.round((collectedFeeAmount / totalFeeAmount) * 100) : 0
            },
            leaves: {
                total: leaves.length,
                pending: pendingLeaves,
                approved: approvedLeaves
            },
            visitors: {
                total: visitors.length,
                inside: visitorsInside
            }
        });
    } catch (error) {
        console.error("Get Dashboard Stats Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getDashboardStats
};
