const mongoose = require("mongoose");

const hostelInfoSchema = new mongoose.Schema(
    {
        hostelName: {
            type: String,
            default: "HostelHub Central Residences"
        },
        institutionName: {
            type: String,
            default: "National Institute of Technology & Engineering"
        },
        address: {
            type: String,
            default: "Campus Sector 4, Academic Enclave"
        },
        academicSession: {
            type: String,
            default: "2026-2027"
        },
        totalCapacity: {
            type: Number,
            default: 200
        },
        feeConfig: {
            hostelFee: { type: Number, default: 25000 },
            messFee: { type: Number, default: 18000 },
            maintenanceFee: { type: Number, default: 2500 }
        },
        blocks: {
            type: [String],
            default: ["Block A", "Block B", "Block C"]
        },
        curfewTime: {
            type: String,
            default: "09:30 PM"
        },
        messTimings: {
            type: String,
            default: "Breakfast: 7:30-9:00 AM | Lunch: 12:30-2:00 PM | Snacks: 5:00-6:00 PM | Dinner: 7:30-9:30 PM"
        },
        helplinePhone: {
            type: String,
            default: "+91 98765 00000"
        },
        helplineEmail: {
            type: String,
            default: "hostel.office@campus.edu"
        },
        rules: {
            type: [String],
            default: [
                "Biometric roll-call is mandatory before 09:30 PM daily.",
                "Prior leave approval is required for overnight absence.",
                "Visitors are allowed only in the reception lounge between 09:00 AM and 06:00 PM.",
                "Electrical appliances such as heaters and induction stoves are prohibited in rooms."
            ]
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("HostelInfo", hostelInfoSchema);
