const mongoose = require("mongoose");

const chatActionSchema = new mongoose.Schema(
    {
        label: { type: String, required: true },
        path: { type: String, default: "" },
        actionType: { type: String, enum: ["navigate", "escalate"], default: "navigate" },
        requiresConfirm: { type: Boolean, default: false }
    },
    { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
    {
        role: {
            type: String,
            enum: ["user", "assistant"],
            required: true
        },
        text: {
            type: String,
            required: true
        },
        mode: {
            type: String,
            enum: ["ai", "fallback"],
            default: "fallback"
        },
        actions: {
            type: [chatActionSchema],
            default: []
        },
        feedback: {
            type: String,
            enum: ["helpful", "unhelpful", null],
            default: null
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }
);

const chatHistorySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
            index: true
        },
        messages: {
            type: [chatMessageSchema],
            default: []
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ChatHistory", chatHistorySchema);
