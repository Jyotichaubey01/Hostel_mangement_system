const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        message: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            enum: ["General", "Fee", "Mess", "Maintenance", "Emergency", "Rules", "Leave", "Complaint", "Attendance", "Room"],
            default: "General"
        },
        priority: {
            type: String,
            enum: ["Normal", "Important", "Urgent"],
            default: "Normal"
        },
        targetRole: {
            type: String,
            enum: ["all", "student", "warden", "director", "parent"],
            default: "all"
        },
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        expiresAt: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Notification", notificationSchema);
