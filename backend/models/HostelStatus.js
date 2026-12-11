const mongoose = require("mongoose");

const hostelStatusSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },
        currentStatus: {
            type: String,
            enum: ["INSIDE", "OUTSIDE"],
            default: "INSIDE"
        },
        lastEntryTime: {
            type: Date,
            default: null
        },
        lastExitTime: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("HostelStatus", hostelStatusSchema);
