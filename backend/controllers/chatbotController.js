const ChatHistory = require("../models/ChatHistory");
const User = require("../models/User");
const { processChatMessage } = require("../services/aiChatService");
const { sendInAppNotification, logAudit } = require("../utils/auditHelper");

const WELCOME_MESSAGE =
    "Hello! 👋 Welcome to StayWise Assistant.\n\nI'm here to help you with your hostel activities. You can ask me about your room, attendance, leave applications, mess menu, fees, complaints, and more.\n\nHow can I help you today?";

const SUGGESTED_QUESTIONS_BY_ROLE = {
    student: [
        "Which room am I assigned?",
        "What is today's mess menu?",
        "Check my attendance",
        "How can I apply for leave?",
        "What is my pending fee balance?"
    ],
    warden: [
        "How many students are outside?",
        "Show pending leave applications",
        "Show pending complaints",
        "Give me today's hostel summary"
    ],
    director: [
        "Show total room occupancy",
        "Give me fee collection summary",
        "Show attendance analytics",
        "How many pending complaints?"
    ],
    admin: [
        "Show total room occupancy",
        "Give me fee collection summary",
        "Show attendance analytics",
        "How many pending complaints?"
    ],
    parent: [
        "What are the hostel rules and curfew?",
        "How can I contact the warden?"
    ]
};

// POST /api/chatbot/message
const sendChatMessage = async (req, res) => {
    try {
        const rawText = req.body?.message;
        if (!rawText || typeof rawText !== "string" || !rawText.trim()) {
            return res.status(400).json({ message: "Please enter a non-empty message." });
        }
        if (rawText.length > 1000) {
            return res.status(400).json({ message: "Message is too long (max 1000 characters)." });
        }

        let chatDoc = await ChatHistory.findOne({ user: req.user.id });
        if (!chatDoc) {
            chatDoc = await ChatHistory.create({ user: req.user.id, messages: [] });
        }

        const result = await processChatMessage(req.user, rawText, chatDoc.messages);

        const userMsg = {
            role: "user",
            text: rawText.trim(),
            mode: result.mode,
            createdAt: new Date()
        };
        const botMsg = {
            role: "assistant",
            text: result.reply,
            mode: result.mode,
            actions: result.actions || [],
            createdAt: new Date()
        };

        chatDoc.messages.push(userMsg, botMsg);
        if (chatDoc.messages.length > 60) {
            chatDoc.messages = chatDoc.messages.slice(-60);
        }
        await chatDoc.save();

        const savedBotMsg = chatDoc.messages[chatDoc.messages.length - 1];

        return res.status(200).json({
            reply: savedBotMsg.text,
            mode: savedBotMsg.mode,
            actions: savedBotMsg.actions,
            messageId: savedBotMsg._id,
            timestamp: savedBotMsg.createdAt
        });
    } catch (error) {
        console.error("Chatbot Message Error:", error);
        return res.status(500).json({ message: "StayWise Assistant encountered an error. Please try again." });
    }
};

// GET /api/chatbot/history
const getChatHistory = async (req, res) => {
    try {
        const chatDoc = await ChatHistory.findOne({ user: req.user.id }).lean();
        return res.status(200).json({
            messages: chatDoc?.messages || [],
            welcomeMessage: WELCOME_MESSAGE,
            suggestedQuestions: SUGGESTED_QUESTIONS_BY_ROLE[req.user.role] || SUGGESTED_QUESTIONS_BY_ROLE.student
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to load chat history." });
    }
};

// DELETE /api/chatbot/history
const clearChatHistory = async (req, res) => {
    try {
        await ChatHistory.findOneAndUpdate(
            { user: req.user.id },
            { $set: { messages: [] } },
            { upsert: true }
        );
        return res.status(200).json({ message: "Chat history cleared." });
    } catch (error) {
        return res.status(500).json({ message: "Unable to clear chat history." });
    }
};

// PUT /api/chatbot/feedback/:messageId
const submitMessageFeedback = async (req, res) => {
    try {
        const { feedback } = req.body || {};
        if (!["helpful", "unhelpful"].includes(feedback)) {
            return res.status(400).json({ message: "Feedback must be 'helpful' or 'unhelpful'." });
        }

        const chatDoc = await ChatHistory.findOne({ user: req.user.id });
        if (!chatDoc) return res.status(404).json({ message: "Chat history not found." });

        const msg = chatDoc.messages.id(req.params.messageId);
        if (!msg) return res.status(404).json({ message: "Message not found." });

        msg.feedback = feedback;
        await chatDoc.save();
        return res.status(200).json({ message: "Feedback recorded.", feedback });
    } catch (error) {
        return res.status(500).json({ message: "Unable to save feedback." });
    }
};

// POST /api/chatbot/escalate
const escalateToWarden = async (req, res) => {
    try {
        const note = String(req.body?.note || "Requested human assistance from StayWise Assistant.").trim().slice(0, 400);
        const user = await User.findById(req.user.id).select("name studentId roomNumber block");
        if (!user) return res.status(404).json({ message: "User not found." });

        await sendInAppNotification({
            title: `Assistance Requested: ${user.name}`,
            message: `${user.name} (${user.studentId || "Resident"}, Room ${user.roomNumber || "N/A"}) escalated via StayWise Assistant: "${note}"`,
            category: "General",
            priority: "Important",
            targetRole: "warden",
            author: req.user.id
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "CHATBOT_ESCALATION",
            category: "USER",
            details: `Escalated to warden: ${note}`,
            ipAddress: req.ip
        });

        return res.status(200).json({
            message: "Your request has been forwarded to the Hostel Warden desk."
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to escalate request." });
    }
};

module.exports = {
    sendChatMessage,
    getChatHistory,
    clearChatHistory,
    submitMessageFeedback,
    escalateToWarden
};
