const mongoose = require("mongoose");

const roomAllocationSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true
        },
        bedNumber: {
            type: String,
            default: "Bed 1"
        },
        preferredSide: {
            type: String,
            default: "Any"
        },
        preferredView: {
            type: String,
            default: "Any"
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
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("RoomAllocation", roomAllocationSchema);
