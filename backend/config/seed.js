const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Fee = require("../models/Fee");
const Mess = require("../models/Mess");
const Notification = require("../models/Notification");

const seedDatabase = async () => {
    try {
        // Seed Default Users if none exist
        const studentPassword = await bcrypt.hash("Student@123", 10);
        const wardenPassword = await bcrypt.hash("Warden@123", 10);
        const directorPassword = await bcrypt.hash("Director@123", 10);

        const usersToSeed = [
            {
                name: "Ayush Sharma",
                email: "student@hostel.com",
                password: studentPassword,
                role: "student",
                studentId: "HST-2026-0842",
                phone: "+91 98765 43210",
                roomNumber: "204",
                block: "Block A",
                department: "Computer Science & Engineering",
                year: "3rd Year",
                bloodGroup: "O+",
                emergencyContact: "+91 91234 56789"
            },
            {
                name: "Dr. Rajesh Sharma",
                email: "warden@hostel.com",
                password: wardenPassword,
                role: "warden",
                phone: "+91 98765 11111",
                department: "Hostel Administration & Student Affairs",
                block: "Block A & B"
            },
            {
                name: "Prof. K. N. Verma",
                email: "director@hostel.com",
                password: directorPassword,
                role: "director",
                phone: "+91 98765 22222",
                department: "Director of Student Residences"
            }
        ];

        for (const u of usersToSeed) {
            const exists = await User.findOne({ email: u.email });
            if (!exists) {
                await User.create(u);
                console.log(`Seeded user: ${u.email} (${u.role})`);
            }
        }

        // Seed Rooms if none exist
        const roomCount = await Room.countDocuments();
        if (roomCount === 0) {
            const sampleRooms = [
                { roomNumber: "101", block: "Block A", floor: 1, capacity: 2, occupiedBeds: 1, type: "double", side: "Left Side", view: "Garden View", facilities: ["High-speed Wi-Fi", "Attached Washroom", "Study Table"] },
                { roomNumber: "102", block: "Block A", floor: 1, capacity: 1, occupiedBeds: 0, type: "single", side: "Right Side", view: "Road View", facilities: ["Air Conditioner", "High-speed Wi-Fi", "Attached Washroom"] },
                { roomNumber: "204", block: "Block A", floor: 2, capacity: 2, occupiedBeds: 1, type: "double", side: "Left Side", view: "Garden View", facilities: ["High-speed Wi-Fi", "Study Table", "Balcony"] },
                { roomNumber: "205", block: "Block B", floor: 2, capacity: 2, occupiedBeds: 0, type: "double", side: "Left Side", view: "Garden View", facilities: ["High-speed Wi-Fi", "Ceiling Fan", "Wardrobe"] },
                { roomNumber: "301", block: "Block B", floor: 3, capacity: 3, occupiedBeds: 1, type: "triple", side: "Right Side", view: "Courtyard View", facilities: ["High-speed Wi-Fi", "Wardrobe", "Study Desk"] },
                { roomNumber: "302", block: "Block B", floor: 3, capacity: 2, occupiedBeds: 2, type: "double", side: "Left Side", view: "Garden View", facilities: ["High-speed Wi-Fi", "Attached Washroom"] }
            ];
            await Room.insertMany(sampleRooms);
            console.log("Seeded default hostel rooms");
        }

        console.log("Database verification and seeding complete.");
    } catch (error) {
        console.warn("Seeding notice (continuing):", error.message);
    }
};

module.exports = seedDatabase;
