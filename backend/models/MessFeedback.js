const mongoose = require("mongoose");

const messFeedbackSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["feedback", "expense"],
            default: "feedback"
        },
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        mealType: {
            type: String,
            enum: ["Breakfast", "Lunch", "Snacks", "Dinner", "General"],
            default: "General"
        },
        rating: {
            type: Number,
            min: 1,
            max: 5,
            default: 4
        },
        comment: {
            type: String,
            default: ""
        },
        expenseTitle: {
            type: String,
            default: ""
        },
        expenseAmount: {
            type: Number,
            default: 0
        },
        expenseDate: {
            type: Date,
            default: Date.now
        },
        recordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("MessFeedback", messFeedbackSchema);
