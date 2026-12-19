const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Fee = require("../models/Fee");
const Mess = require("../models/Mess");
const Notification = require("../models/Notification");

const GIRLS_HOSTEL_NAME = "Mother Teresa Girls Hostel";

const buildGirlsHostelRoomDefs = () => {
    const floors = [
        { floor: 0, prefix: "1" }, // Ground Floor: 106-113
        { floor: 1, prefix: "2" }, // First Floor: 206-213
        { floor: 2, prefix: "3" }  // Second Floor: 306-313
    ];
    const rooms = [];
    for (const { floor, prefix } of floors) {
        for (let num = 6; num <= 13; num++) {
            const suffix = num < 10 ? `0${num}` : `${num}`;
            const roomNumber = `${prefix}${suffix}`;
            const isAC = num <= 8; // 106-108, 206-208, 306-308 are AC; 09-13 Non-AC
            const capacity = num <= 11 ? 6 : 5; // 18*6 + 6*5 = 138 total capacity
            rooms.push({
                roomNumber,
                block: GIRLS_HOSTEL_NAME,
                hostelName: GIRLS_HOSTEL_NAME,
                floor,
                capacity,
                occupiedBeds: 0,
                status: "available",
                acType: isAC ? "AC" : "Non-AC",
                type: "dormitory",
                side: "Left Side",
                view: "Garden View",
                facilities: isAC
                    ? ["Air Conditioner", "High-speed Wi-Fi", "Study Table & Chair", "Wardrobe", "24/7 Power Backup"]
                    : ["High-speed Wi-Fi", "Study Table & Chair", "Wardrobe", "Ceiling Fan", "24/7 Power Backup"],
                occupants: []
            });
        }
    }
    return rooms;
};

const seedGirlsHostelRooms = async () => {
    const defs = buildGirlsHostelRoomDefs();
    const existing = await Room.find({
        roomNumber: { $in: defs.map(d => d.roomNumber) }
    }).select("roomNumber");
    const existingSet = new Set(existing.map(r => r.roomNumber));
    const missing = defs.filter(d => !existingSet.has(d.roomNumber));
    if (missing.length > 0) {
        await Room.insertMany(missing);
        console.log(`Seeded ${missing.length} Mother Teresa Girls Hostel rooms.`);
    }
};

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

        await seedGirlsHostelRooms();
        console.log("Database verification and seeding complete.");
    } catch (error) {
        console.warn("Seeding notice (continuing):", error.message);
    }
};

seedDatabase.seedGirlsHostelRooms = seedGirlsHostelRooms;
module.exports = seedDatabase;
