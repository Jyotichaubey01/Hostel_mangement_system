const Attendance = require("../models/Attendance");
const User = require("../models/User");

// Mark or bulk-mark attendance (Staff)
const markAttendance = async (req, res) => {
    try {
        const { date, records } = req.body;
        // records: [{ studentId, status, checkInTime, remarks }]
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

        res.status(200).json({
            message: `Attendance marked successfully for ${records.length} students`
        });
    } catch (error) {
        console.error("Mark Attendance Error:", error);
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
        const attendancePercentage = totalDays > 0 ? ((presentDays / totalDays) * 100).toFixed(1) : 100;

        res.status(200).json({
            totalDays,
            presentDays,
            absentDays,
            leaveDays,
            attendancePercentage,
            records
        });
    } catch (error) {
        console.error("Get My Attendance Error:", error);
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

        const records = await Attendance.find({
            date: { $gte: targetDate, $lt: nextDay }
        }).populate("student", "name email studentId roomNumber block phone");

        // Also fetch all students to know who hasn't been marked yet
        const students = await User.find({ role: "student" }).select("name email studentId roomNumber block phone");

        res.status(200).json({
            date: targetDate,
            totalStudents: students.length,
            markedCount: records.length,
            records,
            allStudents: students
        });
    } catch (error) {
        console.error("Get Attendance by Date Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    markAttendance,
    getMyAttendance,
    getAttendanceByDate
};
