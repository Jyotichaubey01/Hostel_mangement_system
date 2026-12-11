const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ["Present", "Absent", "On Leave", "Late", "Exited"],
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
        },
        // Entry / Exit & Face Recognition fields
        eventType: {
            type: String,
            enum: ["DAILY", "ENTRY", "EXIT"],
            default: "DAILY",
            index: true
        },
        timestamp: {
            type: Date,
            default: Date.now,
            index: true
        },
        verificationMethod: {
            type: String,
            enum: ["MANUAL", "QR", "FACE_RECOGNITION", "MANUAL_FALLBACK"],
            default: "MANUAL"
        },
        verificationStatus: {
            type: String,
            enum: ["SUCCESS", "FAILED", "PENDING_REVIEW"],
            default: "SUCCESS"
        },
        matchDistance: {
            type: Number,
            default: null
        },
        failureReason: {
            type: String,
            default: ""
        },
        deviceInfo: {
            userAgent: { type: String, default: "" },
            ipAddress: { type: String, default: "" }
        }
    },
    {
        timestamps: true
    }
);

attendanceSchema.index({ student: 1, date: 1 });
attendanceSchema.index({ eventType: 1, timestamp: -1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
