const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ["Present", "Absent", "On Leave", "Late"],
            default: "Present"
        },
        checkInTime: {
            type: String,
            default: "08:00 PM"
        },
        remarks: {
            type: String,
            default: ""
        },
        markedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

// Compound index to prevent duplicate attendance entry for same student on same date
attendanceSchema.index({ student: 1, date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
