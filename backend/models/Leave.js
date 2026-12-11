const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        leaveType: {
            type: String,
            enum: ["Home Visit", "Medical Leave", "Academic / Seminar", "Academic Event", "Personal", "Emergency", "Other"],
            default: "Home Visit"
        },
        fromDate: {
            type: Date,
            required: true
        },
        toDate: {
            type: Date,
            required: true
        },
        destination: {
            type: String,
            required: true,
            trim: true
        },
        reason: {
            type: String,
            required: true,
            trim: true
        },
        emergencyContact: {
            type: String,
            required: true
        },
        parentContact: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },
        remarks: {
            type: String,
            default: ""
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        gatePassId: {
            type: String,
            default: ""
        },
        exitTime: {
            type: Date,
            default: null
        },
        returnTime: {
            type: Date,
            default: null
        },
        returnConfirmed: {
            type: Boolean,
            default: false
        },
        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Leave", leaveSchema);
