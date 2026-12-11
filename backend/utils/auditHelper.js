const AuditLog = require("../models/AuditLog");
const Notification = require("../models/Notification");

const logAudit = async ({ actor = null, actorEmail = "", actorRole = "system", action, category = "AUTH", details = "", ipAddress = "" }) => {
    try {
        await AuditLog.create({
            actor,
            actorEmail,
            actorRole,
            action,
            category,
            details,
            ipAddress
        });
    } catch (error) {
        console.warn("AuditLog write warning:", error.message);
    }
};

const sendInAppNotification = async ({ title, message, category = "General", priority = "Normal", targetRole = "all", recipient = null, author = null }) => {
    try {
        await Notification.create({
            title,
            message,
            category,
            priority,
            targetRole,
            recipient,
            author
        });
    } catch (error) {
        console.warn("In-app notification warning:", error.message);
    }
};

module.exports = {
    logAudit,
    sendInAppNotification
};
