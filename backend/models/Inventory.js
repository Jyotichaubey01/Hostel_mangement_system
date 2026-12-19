const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
    {
        itemName: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            enum: ["Furniture", "Appliances", "Electrical", "Mess Equipment", "Safety", "Other"],
            default: "Furniture"
        },
        hostelName: {
            type: String,
            default: "Mother Teresa Girls Hostel"
        },
        roomNumber: {
            type: String,
            default: "Common Area"
        },
        quantity: {
            type: Number,
            default: 1,
            min: 0
        },
        condition: {
            type: String,
            enum: ["Good", "Fair", "Needs Repair", "Damaged"],
            default: "Good"
        },
        lastVerifiedAt: {
            type: Date,
            default: Date.now
        },
        notes: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

inventorySchema.index({ hostelName: 1, category: 1 });

module.exports = mongoose.model("Inventory", inventorySchema);
