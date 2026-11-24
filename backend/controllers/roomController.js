const Room = require("../models/Room");
const RoomAllocation = require("../models/RoomAllocation");
const User = require("../models/User");

// ==========================================
// CREATE A NEW ROOM
// ==========================================
const createRoom = async (req, res) => {
    try {
        const body = req.body || {};
        const {
            roomNumber,
            block,
            floor,
            capacity,
            type,
            side,
            view,
            facilities
        } = body;

        if (!roomNumber || !block || floor === undefined || capacity === undefined || !type) {
            return res.status(400).json({
                message: "Please provide all room details",
                required: ["roomNumber", "block", "floor", "capacity", "type"]
            });
        }

        const existingRoom = await Room.findOne({ roomNumber });
        if (existingRoom) {
            return res.status(400).json({
                message: "Room already exists"
            });
        }

        const room = await Room.create({
            roomNumber,
            block,
            floor,
            capacity,
            type,
            side: side || "Left Side",
            view: view || "Garden View",
            facilities: facilities || ["High-speed Wi-Fi", "Study Table & Chair", "Wardrobe", "Fan"],
            occupants: [],
            occupiedBeds: 0
        });

        return res.status(201).json({
            message: "Room created successfully",
            room
        });
    } catch (error) {
        console.error("Create Room Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// GET ALL ROOMS
// ==========================================
const getRooms = async (req, res) => {
    try {
        const rooms = await Room.find().populate("occupants", "name email studentId phone");
        return res.status(200).json({
            count: rooms.length,
            rooms
        });
    } catch (error) {
        console.error("Get Rooms Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// GET STUDENT'S CURRENT ROOM
// ==========================================
const getMyRoom = async (req, res) => {
    try {
        const studentId = req.user.id;
        const room = await Room.findOne({ occupants: studentId })
            .populate("occupants", "name email studentId phone department year bloodGroup");

        return res.status(200).json({
            allocated: !!room,
            room: room || null
        });
    } catch (error) {
        console.error("Get My Room Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// ALLOCATE ROOM DIRECTLY (ADMIN/WARDEN)
// ==========================================
const allocateRoom = async (req, res) => {
    try {
        const body = req.body || {};
        const { roomId, studentId } = body;

        if (!roomId || !studentId) {
            return res.status(400).json({
                message: "roomId and studentId are required"
            });
        }

        const room = await Room.findById(roomId);
        if (!room) {
            return res.status(404).json({ message: "Room not found" });
        }

        if (room.occupants.length >= room.capacity) {
            return res.status(400).json({ message: "Room is already full" });
        }

        if (room.occupants.some(occ => occ.toString() === studentId)) {
            return res.status(400).json({ message: "Student is already allocated to this room" });
        }

        // Remove student from any other room first
        await Room.updateMany(
            { occupants: studentId },
            { $pull: { occupants: studentId }, $inc: { occupiedBeds: -1 } }
        );

        room.occupants.push(studentId);
        room.occupiedBeds = room.occupants.length;
        await room.save();

        // Update student profile
        await User.findByIdAndUpdate(studentId, {
            roomNumber: room.roomNumber,
            block: room.block
        });

        return res.status(200).json({
            message: "Room allocated successfully",
            room
        });
    } catch (error) {
        console.error("Allocate Room Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// REQUEST ROOM ALLOCATION (STUDENT)
// ==========================================
const requestRoomAllocation = async (req, res) => {
    try {
        const { roomId, preferredSide, preferredView, bedNumber } = req.body;
        const studentId = req.user.id;

        const room = await Room.findById(roomId);
        if (!room) {
            return res.status(404).json({ message: "Selected room not found" });
        }

        if (room.occupants.length >= room.capacity) {
            return res.status(400).json({ message: "Room is already full" });
        }

        // Check if pending request exists
        const pendingRequest = await RoomAllocation.findOne({
            student: studentId,
            status: "pending"
        });

        if (pendingRequest) {
            return res.status(400).json({
                message: "You already have a pending room allocation request"
            });
        }

        const allocation = await RoomAllocation.create({
            student: studentId,
            room: roomId,
            preferredSide: preferredSide || room.side,
            preferredView: preferredView || room.view,
            bedNumber: bedNumber || `Bed ${room.occupants.length + 1}`,
            status: "pending"
        });

        return res.status(201).json({
            message: "Room allocation request submitted successfully",
            allocation
        });
    } catch (error) {
        console.error("Request Room Allocation Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// GET ALLOCATION REQUESTS (WARDEN / ADMIN)
// ==========================================
const getAllocationRequests = async (req, res) => {
    try {
        const requests = await RoomAllocation.find()
            .populate("student", "name email studentId phone department year")
            .populate("room", "roomNumber block floor capacity occupants")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: requests.length,
            requests
        });
    } catch (error) {
        console.error("Get Allocation Requests Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// ==========================================
// UPDATE ALLOCATION REQUEST (APPROVE/REJECT)
// ==========================================
const updateAllocationRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be approved or rejected" });
        }

        const allocation = await RoomAllocation.findById(id).populate("room");
        if (!allocation) {
            return res.status(404).json({ message: "Allocation request not found" });
        }

        if (status === "approved") {
            const room = await Room.findById(allocation.room._id);
            if (room.occupants.length >= room.capacity) {
                return res.status(400).json({ message: "Cannot approve: Room has reached maximum capacity" });
            }

            // Remove student from any previous rooms
            await Room.updateMany(
                { occupants: allocation.student },
                { $pull: { occupants: allocation.student }, $inc: { occupiedBeds: -1 } }
            );

            // Add student to the requested room
            if (!room.occupants.includes(allocation.student)) {
                room.occupants.push(allocation.student);
                room.occupiedBeds = room.occupants.length;
                await room.save();
            }

            await User.findByIdAndUpdate(allocation.student, {
                roomNumber: room.roomNumber,
                block: room.block
            });
        }

        allocation.status = status;
        allocation.remarks = remarks || (status === "approved" ? "Approved by Hostel Warden" : "Request Declined");
        allocation.approvedBy = req.user.id;
        await allocation.save();

        return res.status(200).json({
            message: `Room allocation ${status} successfully`,
            allocation
        });
    } catch (error) {
        console.error("Update Allocation Request Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

module.exports = {
    createRoom,
    getRooms,
    getMyRoom,
    allocateRoom,
    requestRoomAllocation,
    getAllocationRequests,
    updateAllocationRequest
};