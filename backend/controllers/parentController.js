const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Fee = require("../models/Fee");
const Leave = require("../models/Leave");
const Notification = require("../models/Notification");
const HostelInfo = require("../models/HostelInfo");

// Parent Dashboard Overview — strictly scoped to linkedStudent
const getParentDashboard = async (req, res) => {
    try {
        const parent = await User.findById(req.user.id).select("-password");
        if (!parent || parent.role !== "parent") {
            return res.status(403).json({ message: "Access denied. Parent account required." });
        }

        if (!parent.linkedStudent) {
            return res.status(404).json({ message: "No student is linked to this parent account." });
        }

        const student = await User.findById(parent.linkedStudent).select(
            "name email studentId roomNumber block course department year phone emergencyContact status profilePhoto"
        );
        if (!student) {
            return res.status(404).json({ message: "Linked student record not found." });
        }

        const [attendanceRecords, fees, leaves, notifications, hostelInfo] = await Promise.all([
            Attendance.find({ student: student._id }).sort({ date: -1 }).limit(30),
            Fee.find({ student: student._id }).sort({ dueDate: 1 }),
            Leave.find({ student: student._id }).sort({ createdAt: -1 }),
            Notification.find({
                $or: [
                    { targetRole: { $in: ["all", "parent"] }, recipient: null },
                    { recipient: student._id },
                    { recipient: parent._id }
                ]
            }).sort({ createdAt: -1 }).limit(15),
            HostelInfo.findOne()
        ]);

        const totalDays = attendanceRecords.length;
        const presentDays = attendanceRecords.filter(r => r.status === "Present").length;
        const attendancePercentage = totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(1)) : 0;

        const totalFees = fees.reduce((sum, f) => sum + f.amount, 0);
        const paidFees = fees.filter(f => f.status === "paid").reduce((sum, f) => sum + f.amount, 0);

        res.status(200).json({
            parent: { name: parent.name, email: parent.email, phone: parent.phone },
            student,
            attendance: {
                totalDays,
                presentDays,
                absentDays: attendanceRecords.filter(r => r.status === "Absent").length,
                percentage: attendancePercentage,
                records: attendanceRecords
            },
            fees: {
                totalFees,
                paidFees,
                pendingFees: totalFees - paidFees,
                records: fees
            },
            leaves,
            notifications,
            emergencyContact: {
                hostelName: hostelInfo?.hostelName || "HostelHub Central Residences",
                helplinePhone: hostelInfo?.helplinePhone || "+91 98765 00000",
                helplineEmail: hostelInfo?.helplineEmail || "hostel.office@campus.edu",
                curfewTime: hostelInfo?.curfewTime || "09:30 PM"
            }
        });
    } catch (error) {
        console.error("Parent Dashboard Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = { getParentDashboard };
