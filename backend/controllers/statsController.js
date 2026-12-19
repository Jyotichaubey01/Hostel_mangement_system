const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Fee = require("../models/Fee");
const Leave = require("../models/Leave");
const Visitor = require("../models/Visitor");
const Attendance = require("../models/Attendance");
const MessFeedback = require("../models/MessFeedback");
const HostelStatus = require("../models/HostelStatus");
const AuditLog = require("../models/AuditLog");

const getDateRangeFilter = (range, from, to) => {
    const now = new Date();
    let start = null;
    let end = new Date();

    if (range === "daily") {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === "weekly") {
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "monthly") {
        start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (range === "yearly") {
        start = new Date(now.getFullYear(), 0, 1);
    } else if (range === "custom" && from) {
        start = new Date(from);
        if (to) {
            end = new Date(to);
            end.setHours(23, 59, 59, 999);
        }
    }

    return start ? { $gte: start, $lte: end } : null;
};

const monthLabel = (d) => {
    const dt = new Date(d);
    return dt.toLocaleString("en-US", { month: "short", year: "2-digit" });
};

const getDashboardStats = async (req, res) => {
    try {
        const { range = "all", from, to } = req.query;
        const createdFilter = getDateRangeFilter(range, from, to);
        const dateQuery = createdFilter ? { createdAt: createdFilter } : {};
        const attDateQuery = createdFilter ? { date: createdFilter } : {};

        const [
            students,
            wardens,
            rooms,
            complaints,
            fees,
            leaves,
            visitors,
            attendanceRecords,
            messRecords,
            hostelStatuses,
            recentAuditLogs
        ] = await Promise.all([
            User.find({ role: "student", ...dateQuery }).select("name email studentId status roomNumber block admissionDate createdAt").sort({ createdAt: -1 }),
            User.find({ role: "warden" }).select("name email phone department block"),
            Room.find(),
            Complaint.find(dateQuery),
            Fee.find(dateQuery).populate("student", "name studentId email roomNumber"),
            Leave.find(dateQuery),
            Visitor.find(dateQuery),
            Attendance.find(attDateQuery),
            MessFeedback.find(dateQuery),
            HostelStatus.find(),
            AuditLog.find().populate("actor", "name role").sort({ createdAt: -1 }).limit(8)
        ]);

        // Room calculation
        const totalRooms = rooms.length;
        let totalCapacity = 0;
        let totalOccupiedBeds = 0;
        const blockMap = {};

        rooms.forEach(r => {
            const cap = r.capacity || 0;
            const occ = r.occupants ? r.occupants.length : (r.occupiedBeds || 0);
            totalCapacity += cap;
            totalOccupiedBeds += occ;

            const blockName = r.block || "Unassigned";
            if (!blockMap[blockName]) {
                blockMap[blockName] = { block: blockName, rooms: 0, capacity: 0, occupied: 0 };
            }
            blockMap[blockName].rooms += 1;
            blockMap[blockName].capacity += cap;
            blockMap[blockName].occupied += occ;
        });

        const occupiedRooms = rooms.filter(r => (r.occupants ? r.occupants.length : (r.occupiedBeds || 0)) >= (r.capacity || 1)).length;
        const availableRooms = totalRooms - occupiedRooms;
        const availableBeds = Math.max(0, totalCapacity - totalOccupiedBeds);
        const occupancyRate = totalCapacity > 0 ? Math.round((totalOccupiedBeds / totalCapacity) * 100) : 0;

        const blockBreakdown = Object.values(blockMap).map(b => ({
            ...b,
            rate: b.capacity > 0 ? Math.round((b.occupied / b.capacity) * 100) : 0
        }));

        // Monthly student admissions
        const admissionMap = {};
        students.forEach(s => {
            const lbl = monthLabel(s.admissionDate || s.createdAt);
            admissionMap[lbl] = (admissionMap[lbl] || 0) + 1;
        });
        const monthlyAdmissions = Object.entries(admissionMap).map(([month, count]) => ({ month, count }));

        // Complaints
        const totalComplaints = complaints.length;
        const pendingComplaints = complaints.filter(c => c.status === "pending").length;
        const inProgressComplaints = complaints.filter(c => c.status === "in-progress").length;
        const resolvedComplaints = complaints.filter(c => c.status === "resolved").length;

        const resolvedWithDates = complaints.filter(c => c.status === "resolved" && c.resolvedAt);
        const avgResolutionHours = resolvedWithDates.length > 0
            ? Number((resolvedWithDates.reduce((s, c) => s + (new Date(c.resolvedAt) - new Date(c.createdAt)) / 3600000, 0) / resolvedWithDates.length).toFixed(1))
            : 0;

        const categoryMap = {};
        complaints.forEach(c => {
            const cat = c.category || "Other";
            categoryMap[cat] = (categoryMap[cat] || 0) + 1;
        });

        // Fee stats & monthly fee collection
        const totalFeeAmount = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
        const collectedFeeAmount = fees.filter(f => f.status === "paid").reduce((sum, f) => sum + (f.amount || 0), 0);
        const pendingFeeAmount = totalFeeAmount - collectedFeeAmount;
        const paidFeeCount = fees.filter(f => f.status === "paid").length;
        const pendingFeeCount = fees.filter(f => f.status === "pending").length;

        const feeMonthMap = {};
        fees.forEach(f => {
            const lbl = monthLabel(f.paymentDate || f.dueDate || f.createdAt);
            if (!feeMonthMap[lbl]) feeMonthMap[lbl] = { month: lbl, collected: 0, pending: 0 };
            if (f.status === "paid") feeMonthMap[lbl].collected += f.amount || 0;
            else feeMonthMap[lbl].pending += f.amount || 0;
        });
        const monthlyFeeCollection = Object.values(feeMonthMap);

        const defaulters = fees
            .filter(f => f.status === "pending" && new Date(f.dueDate) < new Date())
            .map(f => ({
                id: f._id,
                studentName: f.student?.name || "Unknown",
                studentId: f.student?.studentId || "-",
                roomNumber: f.student?.roomNumber || "-",
                amount: f.amount,
                dueDate: f.dueDate,
                feeType: f.feeType
            }));

        // Leave stats & overdue returns
        const now = new Date();
        const overdueReturns = leaves.filter(l => l.status === "approved" && !l.returnConfirmed && new Date(l.toDate) < now).length;

        // Attendance stats & trends
        const totalAttendanceEntries = attendanceRecords.length;
        const presentEntries = attendanceRecords.filter(a => a.status === "Present").length;
        const absentEntries = attendanceRecords.filter(a => a.status === "Absent").length;
        const onLeaveEntries = attendanceRecords.filter(a => a.status === "On Leave").length;
        const attendanceRate = totalAttendanceEntries > 0
            ? Number(((presentEntries / totalAttendanceEntries) * 100).toFixed(1))
            : 0;

        const attDayMap = {};
        attendanceRecords.forEach(a => {
            const dStr = new Date(a.date).toISOString().split("T")[0];
            if (!attDayMap[dStr]) attDayMap[dStr] = { date: dStr, present: 0, absent: 0, leave: 0 };
            if (a.status === "Present") attDayMap[dStr].present += 1;
            else if (a.status === "Absent") attDayMap[dStr].absent += 1;
            else attDayMap[dStr].leave += 1;
        });
        const attendanceTrends = Object.values(attDayMap).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);

        // Mess feedback & expense stats
        const messFeedbacks = messRecords.filter(m => m.type === "feedback");
        const messExpenses = messRecords.filter(m => m.type === "expense");
        const avgMessRating = messFeedbacks.length > 0
            ? Number((messFeedbacks.reduce((s, m) => s + (m.rating || 0), 0) / messFeedbacks.length).toFixed(1))
            : 0;
        const totalMessExpense = messExpenses.reduce((s, m) => s + (m.expenseAmount || 0), 0);

        const wardenList = wardens.map(w => ({
            id: w._id,
            name: w.name,
            email: w.email,
            phone: w.phone || "Not provided",
            department: w.department || "Hostel Administration",
            assignedBlock: w.block || "All Blocks"
        }));

        const insideCount = hostelStatuses.filter(s => s.currentStatus === "INSIDE").length;
        const outsideCount = hostelStatuses.filter(s => s.currentStatus === "OUTSIDE").length;

        const girlsRooms = rooms.filter(r => (r.block || "").toLowerCase().includes("girl") || (r.hostelName || "").toLowerCase().includes("girl"));
        const otherRooms = rooms.filter(r => !((r.block || "").toLowerCase().includes("girl") || (r.hostelName || "").toLowerCase().includes("girl")));
        const sumCap = (arr) => arr.reduce((s, r) => s + (r.capacity || 0), 0);
        const sumOcc = (arr) => arr.reduce((s, r) => s + (r.occupants ? r.occupants.length : (r.occupiedBeds || 0)), 0);

        const monthlyAttMap = {};
        attendanceRecords.forEach(a => {
            const lbl = monthLabel(a.date || a.createdAt);
            if (!monthlyAttMap[lbl]) monthlyAttMap[lbl] = { month: lbl, present: 0, absent: 0, leave: 0 };
            if (a.status === "present") monthlyAttMap[lbl].present += 1;
            else if (a.status === "absent") monthlyAttMap[lbl].absent += 1;
            else if (a.status === "leave") monthlyAttMap[lbl].leave += 1;
        });

        res.status(200).json({
            rooms: {
                totalRooms,
                occupiedRooms,
                availableRooms,
                totalCapacity,
                totalOccupiedBeds,
                availableBeds,
                occupancyRate,
                blockBreakdown,
                genderBreakdown: {
                    girlsHostel: { rooms: girlsRooms.length, capacity: sumCap(girlsRooms), occupied: sumOcc(girlsRooms) },
                    otherHostels: { rooms: otherRooms.length, capacity: sumCap(otherRooms), occupied: sumOcc(otherRooms) }
                }
            },
            gateStatus: {
                insideCount,
                outsideCount,
                totalTracked: hostelStatuses.length
            },
            users: {
                totalStudents: students.length,
                activeStudents: students.filter(s => s.status !== "inactive").length,
                totalWardens: wardens.length,
                wardenList,
                monthlyAdmissions,
                recentRegistrations: students.slice(0, 5)
            },
            recentActivities: recentAuditLogs,
            monthlyAttendance: Object.values(monthlyAttMap),
            complaints: {
                total: totalComplaints,
                pending: pendingComplaints,
                inProgress: inProgressComplaints,
                resolved: resolvedComplaints,
                avgResolutionHours,
                byCategory: categoryMap
            },
            fees: {
                totalAmount: totalFeeAmount,
                collectedAmount: collectedFeeAmount,
                pendingAmount: pendingFeeAmount,
                paidCount: paidFeeCount,
                pendingCount: pendingFeeCount,
                collectionRate: totalFeeAmount > 0 ? Math.round((collectedFeeAmount / totalFeeAmount) * 100) : 0,
                monthlyFeeCollection,
                defaulters
            },
            leaves: {
                total: leaves.length,
                pending: leaves.filter(l => l.status === "pending").length,
                approved: leaves.filter(l => l.status === "approved").length,
                rejected: leaves.filter(l => l.status === "rejected").length,
                overdueReturns
            },
            visitors: {
                total: visitors.length,
                inside: visitors.filter(v => v.status === "Inside").length
            },
            attendance: {
                totalEntries: totalAttendanceEntries,
                presentEntries,
                absentEntries,
                onLeaveEntries,
                attendanceRate,
                trends: attendanceTrends
            },
            mess: {
                avgRating: avgMessRating,
                feedbackCount: messFeedbacks.length,
                totalExpense: totalMessExpense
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
