const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
    {
        trackingId: {
            type: String,
            unique: true,
            default: () => `CMP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`
        },
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            enum: ["Water", "Electricity", "Cleaning", "Food Quality", "Room Maintenance", "Internet", "WiFi / Internet", "Washroom", "Mess", "Other"],
            default: "Other"
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High", "Urgent"],
            default: "Medium"
        },
        roomNumber: {
            type: String,
            default: ""
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        imageUrl: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["pending", "in-progress", "resolved"],
            default: "pending"
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        adminResponse: {
            type: String,
            default: ""
        },
        resolvedAt: {
            type: Date,
            default: null
        },
        studentFeedback: {
            rating: { type: Number, min: 1, max: 5, default: null },
            comment: { type: String, default: "" }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Complaint", complaintSchema);
