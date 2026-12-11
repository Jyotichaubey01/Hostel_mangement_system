const mongoose = require("mongoose");

const faceProfileSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },
        encryptedDescriptor: {
            type: String,
            required: true,
            select: false // Never expose biometric template in normal queries
        },
        sampleCount: {
            type: Number,
            default: 1,
            min: 1
        },
        consentGiven: {
            type: Boolean,
            required: true,
            default: false
        },
        consentTimestamp: {
            type: Date,
            default: Date.now
        },
        registrationStatus: {
            type: String,
            enum: ["NOT_REGISTERED", "REGISTERED", "REVOKED"],
            default: "REGISTERED"
        },
        registeredAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("FaceProfile", faceProfileSchema);
