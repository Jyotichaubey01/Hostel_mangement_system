const mongoose = require("mongoose");

const messMenuSchema = new mongoose.Schema(
    {
        day: {
            type: String,
            enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            required: true,
            unique: true
        },
        breakfast: {
            type: String,
            required: true
        },
        lunch: {
            type: String,
            required: true
        },
        snacks: {
            type: String,
            default: "Tea / Coffee & Biscuits"
        },
        dinner: {
            type: String,
            required: true
        },
        specialItem: {
            type: String,
            default: "Seasonal Fruit / Dessert"
        },
        timings: {
            breakfast: { type: String, default: "7:30 AM - 9:30 AM" },
            lunch: { type: String, default: "12:30 PM - 2:30 PM" },
            snacks: { type: String, default: "5:00 PM - 6:00 PM" },
            dinner: { type: String, default: "7:45 PM - 9:45 PM" }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Mess", messMenuSchema);
