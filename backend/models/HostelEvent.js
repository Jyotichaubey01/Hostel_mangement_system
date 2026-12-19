const mongoose = require("mongoose");

const hostelEventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        eventDate: {
            type: Date,
            required: true
        },
        timeSlot: {
            type: String,
            default: "05:00 PM"
        },
        venue: {
            type: String,
            default: "Recreational Courtyard"
        },
        category: {
            type: String,
            enum: ["Cultural", "Sports", "Academic", "Inspection", "Maintenance", "General"],
            default: "General"
        },
        hostelScope: {
            type: String,
            default: "All Hostels"
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

hostelEventSchema.index({ eventDate: 1 });

module.exports = mongoose.model("HostelEvent", hostelEventSchema);
