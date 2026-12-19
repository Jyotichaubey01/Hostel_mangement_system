const mongoose = require("mongoose");

const lostFoundSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["lost", "found"],
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        location: {
            type: String,
            default: "Hostel Campus"
        },
        category: {
            type: String,
            enum: ["Electronics", "ID Card / Docs", "Keys", "Clothing", "Books", "Other"],
            default: "Other"
        },
        status: {
            type: String,
            enum: ["open", "claimed", "resolved"],
            default: "open"
        },
        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        contactInfo: {
            type: String,
            default: ""
        },
        claimedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    { timestamps: true }
);

lostFoundSchema.index({ type: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("LostFound", lostFoundSchema);
