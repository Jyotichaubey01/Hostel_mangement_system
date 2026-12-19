const mongoose = require("mongoose");

const sosAlertSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        message: {
            type: String,
            default: "Emergency SOS triggered by hostel resident"
        },
        location: {
            type: String,
            default: "Hostel Campus"
        },
        roomNumber: {
            type: String,
            default: ""
        },
        block: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["active", "acknowledged", "resolved"],
            default: "active"
        },
        acknowledgedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        resolvedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

sosAlertSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("SosAlert", sosAlertSchema);
