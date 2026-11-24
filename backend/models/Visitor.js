const mongoose = require("mongoose");

const visitorSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        visitorName: {
            type: String,
            required: true,
            trim: true
        },
        relationship: {
            type: String,
            enum: ["Parent", "Sibling", "Guardian", "Relative", "Friend", "Other"],
            default: "Parent"
        },
        contactNumber: {
            type: String,
            required: true,
            trim: true
        },
        idProofType: {
            type: String,
            default: "Aadhar / Govt ID"
        },
        idProofNumber: {
            type: String,
            default: ""
        },
        visitDate: {
            type: Date,
            default: Date.now
        },
        inTime: {
            type: String,
            required: true
        },
        outTime: {
            type: String,
            default: ""
        },
        purpose: {
            type: String,
            required: true,
            trim: true
        },
        status: {
            type: String,
            enum: ["Inside", "Checked Out"],
            default: "Inside"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Visitor", visitorSchema);
