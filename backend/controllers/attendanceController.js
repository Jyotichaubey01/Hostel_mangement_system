const Attendance = require("../models/Attendance");
const User = require("../models/User");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");

// Mark or bulk-mark attendance (Staff)
const markAttendance = async (req, res) => {
    try {
        const { date, records } = req.body;
        const attendanceDate = date ? new Date(date) : new Date();
        attendanceDate.setHours(0, 0, 0, 0);

        if (!records || !Array.isArray(records)) {
            return res.status(400).json({ message: "Attendance records array is required" });
        }

        const operations = records.map(rec => ({
            updateOne: {
                filter: { student: rec.studentId, date: attendanceDate },
                update: {
                    $set: {
                        status: rec.status || "Present",
                        checkInTime: rec.checkInTime || "08:00 PM",
                        remarks: rec.remarks || "",
                        markedBy: req.user.id
                    }
                },
                upsert: true
            }
        }));

        await Attendance.bulkWrite(operations);

        // Send alert to absent students
        const absentIds = records.filter(r => r.status === "Absent").map(r => r.studentId);
        for (const sid of absentIds) {
            await sendInAppNotification({
                title: "Attendance Alert: Marked Absent",
                message: `You were marked Absent on ${attendanceDate.toLocaleDateString()}. Contact the Warden if this is an error.`,
                category: "Attendance",
                priority: "Important",
                targetRole: "student",
                recipient: sid,
                author: req.user.id
            });
        }

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "ATTENDANCE_MARKED",
            category: "ATTENDANCE",
            details: `Marked attendance for ${records.length} students on ${attendanceDate.toISOString().split("T")[0]}`,
            ipAddress: req.ip
        });

        res.status(200).json({
            message: `Attendance marked successfully for ${records.length} students`
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// QR-code self check-in with server-side date verification and duplicate protection
const qrCheckIn = async (req, res) => {
    try {
        const { qrToken } = req.body;
        const todayStr = new Date().toISOString().split("T")[0];
        const expectedPrefix = `HOSTELHUB-ATT-${todayStr}`;

        if (!qrToken || !String(qrToken).startsWith(expectedPrefix)) {
            return res.status(400).json({
                message: "Invalid or expired QR attendance code for today."
            });
        }

        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);

        const existing = await Attendance.findOne({ student: req.user.id, date: todayDate });
        if (existing) {
            return res.status(400).json({
                message: `Attendance already recorded for today (${existing.status}). Duplicate scan blocked.`
            });
        }

        const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const record = await Attendance.create({
            student: req.user.id,
            date: todayDate,
            status: "Present",
            checkInTime: nowTime,
            remarks: "QR Self Check-In"
        });

        res.status(201).json({
            message: "QR Attendance recorded successfully!",
            record
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get student's personal attendance history
const getMyAttendance = async (req, res) => {
    try {
        const records = await Attendance.find({ student: req.user.id }).sort({ date: -1 });
        const totalDays = records.length;
        const presentDays = records.filter(r => r.status === "Present").length;
        const absentDays = records.filter(r => r.status === "Absent").length;
        const leaveDays = records.filter(r => r.status === "On Leave").length;
        const attendancePercentage = totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(1)) : 0;

        res.status(200).json({
            totalDays,
            presentDays,
            absentDays,
            leaveDays,
            attendancePercentage,
            lowAttendanceAlert: totalDays > 0 && attendancePercentage < 75,
            records
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get attendance for all students by date (Staff)
const getAttendanceByDate = async (req, res) => {
    try {
        const targetDate = req.query.date ? new Date(req.query.date) : new Date();
        targetDate.setHours(0, 0, 0, 0);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);

        const [records, students] = await Promise.all([
            Attendance.find({ date: { $gte: targetDate, $lt: nextDay } }).populate("student", "name email studentId roomNumber block phone"),
            User.find({ role: "student", status: { $ne: "inactive" } }).select("name email studentId roomNumber block phone")
        ]);

        res.status(200).json({
            date: targetDate,
            totalStudents: students.length,
            markedCount: records.length,
            records,
            allStudents: students
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get attendance summary across all students (Staff)
const getAttendanceSummary = async (req, res) => {
    try {
        const [students, allRecords] = await Promise.all([
            User.find({ role: "student" }).select("name email studentId roomNumber block course year"),
            Attendance.find()
        ]);

        const summary = students.map(s => {
            const recs = allRecords.filter(r => r.student.toString() === s._id.toString());
            const totalDays = recs.length;
            const presentDays = recs.filter(r => r.status === "Present").length;
            const absentDays = recs.filter(r => r.status === "Absent").length;
            const leaveDays = recs.filter(r => r.status === "On Leave").length;
            const percentage = totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(1)) : 0;

            return {
                studentId: s._id,
                rollId: s.studentId,
                name: s.name,
                email: s.email,
                roomNumber: s.roomNumber || "Unassigned",
                block: s.block || "-",
                totalDays,
                presentDays,
                absentDays,
                leaveDays,
                percentage,
                lowAttendance: totalDays > 0 && percentage < 75
            };
        });

        const totalRecords = allRecords.length;
        const totalPresent = allRecords.filter(r => r.status === "Present").length;
        const overallRate = totalRecords > 0 ? Number(((totalPresent / totalRecords) * 100).toFixed(1)) : 0;
        const lowAttendanceCount = summary.filter(s => s.lowAttendance).length;

        res.status(200).json({
            overallRate,
            totalRecords,
            totalPresent,
            lowAttendanceCount,
            summary
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    markAttendance,
    qrCheckIn,
    getMyAttendance,
    getAttendanceByDate,
    getAttendanceSummary
};
