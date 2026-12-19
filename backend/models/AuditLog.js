const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        actorEmail: {
            type: String,
            default: ""
        },
        actorRole: {
            type: String,
            default: "system"
        },
        action: {
            type: String,
            required: true
        },
        category: {
            type: String,
            enum: ["AUTH", "USER", "ROOM", "FEE", "COMPLAINT", "LEAVE", "ATTENDANCE", "MESS", "SETTINGS", "FACE", "ENTRY_EXIT", "SECURITY"],
            default: "AUTH"
        },
        details: {
            type: String,
            default: ""
        },
        ipAddress: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
