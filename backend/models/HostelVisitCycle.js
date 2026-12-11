const mongoose = require("mongoose");

const hostelVisitCycleSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        cycleId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        qrTokenHash: {
            type: String,
            required: true,
            unique: true
        },
        qrPayload: {
            type: String,
            required: true
        },
        exitAttendanceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Attendance",
            default: null
        },
        entryAttendanceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Attendance",
            default: null
        },
        exitTime: {
            type: Date,
            required: true,
            index: true
        },
        entryTime: {
            type: Date,
            default: null
        },
        status: {
            type: String,
            enum: ["PENDING_RETURN", "COMPLETED", "OVERDUE"],
            default: "PENDING_RETURN",
            index: true
        }
    },
    { timestamps: true }
);

// Guarantee at most ONE active PENDING_RETURN cycle per student at any time
hostelVisitCycleSchema.index(
    { studentId: 1 },
    { unique: true, partialFilterExpression: { status: "PENDING_RETURN" } }
);

module.exports = mongoose.model("HostelVisitCycle", hostelVisitCycleSchema);
