const Room = require("../models/Room");
const RoomAllocation = require("../models/RoomAllocation");
const User = require("../models/User");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");
const { seedGirlsHostelRooms } = require("../config/seed");

// CREATE A NEW ROOM
const createRoom = async (req, res) => {
    try {
        const { roomNumber, block, floor, capacity, type, side, view, facilities } = req.body || {};
        if (!roomNumber || !block || floor === undefined || capacity === undefined || !type) {
            return res.status(400).json({ message: "Please provide all room details" });
        }

        const existingRoom = await Room.findOne({ roomNumber });
        if (existingRoom) {
            return res.status(400).json({ message: "Room already exists" });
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
            occupiedBeds: 0,
            status: "available"
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "ROOM_CREATED",
            category: "ROOM",
            details: `Created Room ${roomNumber} (${block})`,
            ipAddress: req.ip
        });

        return res.status(201).json({ message: "Room created successfully", room });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET ALL ROOMS
const getRooms = async (req, res) => {
    try {
        const rooms = await Room.find()
            .populate("occupants", "name email studentId phone course department year")
            .sort({ block: 1, roomNumber: 1 });
        return res.status(200).json({ count: rooms.length, rooms });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET STUDENT'S CURRENT ROOM
const getMyRoom = async (req, res) => {
    try {
        const room = await Room.findOne({ occupants: req.user.id })
            .populate("occupants", "name email studentId phone department year bloodGroup");
        return res.status(200).json({ allocated: !!room, room: room || null });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ALLOCATE OR TRANSFER ROOM DIRECTLY (WARDEN/DIRECTOR)
const allocateRoom = async (req, res) => {
    try {
        const { roomId, studentId } = req.body || {};
        if (!roomId || !studentId) {
            return res.status(400).json({ message: "roomId and studentId are required" });
        }

        const [room, student] = await Promise.all([
            Room.findById(roomId),
            User.findById(studentId)
        ]);
        if (!room) return res.status(404).json({ message: "Room not found" });
        if (!student || student.role !== "student") return res.status(404).json({ message: "Student not found" });
        if (room.status === "maintenance") {
            return res.status(400).json({ message: "Cannot allocate: Room is currently under maintenance" });
        }
        if (room.occupants.length >= room.capacity) {
            return res.status(400).json({ message: "Cannot allocate: Room has reached maximum bed capacity" });
        }
        if (room.occupants.some(occ => occ.toString() === studentId)) {
            return res.status(400).json({ message: "Student is already allocated to this room" });
        }

        // Remove student from any previous room and log vacation
        const prevRooms = await Room.find({ occupants: studentId });
        for (const pr of prevRooms) {
            pr.occupants = pr.occupants.filter(o => o.toString() !== studentId);
            pr.occupiedBeds = pr.occupants.length;
            if (pr.status === "full" && pr.occupiedBeds < pr.capacity) pr.status = "available";
            pr.allocationHistory.push({ student: student._id, studentName: student.name, action: "transferred" });
            await pr.save();
        }

        room.occupants.push(studentId);
        room.occupiedBeds = room.occupants.length;
        if (room.occupiedBeds >= room.capacity) room.status = "full";
        room.allocationHistory.push({ student: student._id, studentName: student.name, action: "allocated" });
        await room.save();

        // Update student room & roomHistory
        if (student.roomHistory && student.roomHistory.length > 0) {
            const last = student.roomHistory[student.roomHistory.length - 1];
            if (!last.vacatedAt) last.vacatedAt = new Date();
        }
        student.roomNumber = room.roomNumber;
        student.block = room.block;
        student.roomHistory.push({ roomNumber: room.roomNumber, block: room.block, allocatedAt: new Date() });
        await student.save();

        await sendInAppNotification({
            title: "Room Allocation Updated",
            message: `You have been allocated Room ${room.roomNumber} (${room.block}).`,
            category: "Room",
            priority: "Important",
            targetRole: "student",
            recipient: student._id,
            author: req.user.id
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "ROOM_ALLOCATED",
            category: "ROOM",
            details: `Allocated Room ${room.roomNumber} to ${student.name}`,
            ipAddress: req.ip
        });

        return res.status(200).json({ message: "Room allocated successfully", room });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// UPDATE ROOM MAINTENANCE / INSPECTION STATUS (STAFF)
const updateRoomStatus = async (req, res) => {
    try {
        const { status, maintenanceNotes, inspectionRemarks } = req.body;
        const room = await Room.findById(req.params.id);
        if (!room) return res.status(404).json({ message: "Room not found" });

        if (status && ["available", "full", "maintenance"].includes(status)) {
            if (status === "available" && room.occupiedBeds >= room.capacity) {
                room.status = "full";
            } else {
                room.status = status;
            }
        }
        if (maintenanceNotes !== undefined) room.maintenanceNotes = maintenanceNotes;
        if (inspectionRemarks !== undefined) {
            room.inspectionRemarks = inspectionRemarks;
            room.lastInspectedAt = new Date();
        }

        await room.save();

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "ROOM_STATUS_UPDATED",
            category: "ROOM",
            details: `Updated Room ${room.roomNumber} status to ${room.status}`,
            ipAddress: req.ip
        });

        return res.status(200).json({ message: "Room status updated", room });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// REQUEST ROOM ALLOCATION OR TRANSFER (STUDENT)
const requestRoomAllocation = async (req, res) => {
    try {
        const { roomId, preferredSide, preferredView, bedNumber } = req.body;
        const studentId = req.user.id;

        const room = await Room.findById(roomId);
        if (!room) return res.status(404).json({ message: "Selected room not found" });
        if (room.status === "maintenance") {
            return res.status(400).json({ message: "Selected room is under maintenance" });
        }
        if (room.occupants.length >= room.capacity) {
            return res.status(400).json({ message: "Room is already full" });
        }

        const pendingRequest = await RoomAllocation.findOne({ student: studentId, status: "pending" });
        if (pendingRequest) {
            return res.status(400).json({ message: "You already have a pending room allocation request" });
        }

        const allocation = await RoomAllocation.create({
            student: studentId,
            room: roomId,
            preferredSide: preferredSide || room.side,
            preferredView: preferredView || room.view,
            bedNumber: bedNumber || `Bed ${room.occupants.length + 1}`,
            status: "pending"
        });

        return res.status(201).json({ message: "Room allocation request submitted successfully", allocation });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET ALLOCATION REQUESTS (STAFF)
const getAllocationRequests = async (req, res) => {
    try {
        const requests = await RoomAllocation.find()
            .populate("student", "name email studentId phone department year")
            .populate("room", "roomNumber block floor capacity occupants status")
            .sort({ createdAt: -1 });
        return res.status(200).json({ count: requests.length, requests });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// APPROVE / REJECT ALLOCATION REQUEST (STAFF)
const updateAllocationRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;
        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be approved or rejected" });
        }

        const allocation = await RoomAllocation.findById(id).populate("room");
        if (!allocation) return res.status(404).json({ message: "Allocation request not found" });

        if (status === "approved") {
            const room = await Room.findById(allocation.room._id);
            if (!room || room.status === "maintenance") {
                return res.status(400).json({ message: "Cannot approve: Room is unavailable or under maintenance" });
            }
            if (room.occupants.length >= room.capacity) {
                return res.status(400).json({ message: "Cannot approve: Room has reached maximum capacity" });
            }

            const student = await User.findById(allocation.student);
            const prevRooms = await Room.find({ occupants: allocation.student });
            for (const pr of prevRooms) {
                pr.occupants = pr.occupants.filter(o => o.toString() !== allocation.student.toString());
                pr.occupiedBeds = pr.occupants.length;
                if (pr.status === "full" && pr.occupiedBeds < pr.capacity) pr.status = "available";
                await pr.save();
            }

            if (!room.occupants.includes(allocation.student)) {
                room.occupants.push(allocation.student);
                room.occupiedBeds = room.occupants.length;
                if (room.occupiedBeds >= room.capacity) room.status = "full";
                room.allocationHistory.push({ student: allocation.student, studentName: student?.name || "Student", action: "allocated" });
                await room.save();
            }

            if (student) {
                if (student.roomHistory && student.roomHistory.length > 0) {
                    const last = student.roomHistory[student.roomHistory.length - 1];
                    if (!last.vacatedAt) last.vacatedAt = new Date();
                }
                student.roomNumber = room.roomNumber;
                student.block = room.block;
                student.roomHistory.push({ roomNumber: room.roomNumber, block: room.block, allocatedAt: new Date() });
                await student.save();
            }
        }

        allocation.status = status;
        allocation.remarks = remarks || (status === "approved" ? "Approved by Hostel Warden" : "Request Declined");
        allocation.approvedBy = req.user.id;
        await allocation.save();

        await sendInAppNotification({
            title: `Room Request ${status === "approved" ? "Approved" : "Rejected"}`,
            message: allocation.remarks,
            category: "Room",
            priority: "Important",
            targetRole: "student",
            recipient: allocation.student,
            author: req.user.id
        });

        return res.status(200).json({ message: `Room allocation ${status} successfully`, allocation });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// GET MOTHER TERESA GIRLS HOSTEL ROOMS (ROLE-AWARE PRIVACY)
const getGirlsHostelRooms = async (req, res) => {
    try {
        const existingCount = await Room.countDocuments({ block: "Mother Teresa Girls Hostel" });
        if (existingCount < 24) {
            await seedGirlsHostelRooms();
        }

        const rooms = await Room.find({ block: "Mother Teresa Girls Hostel" })
            .populate("occupants", "name email studentId phone course department year")
            .sort({ floor: 1, roomNumber: 1 });

        const userRole = req.user?.role;
        const userId = req.user?.id;
        const isStaff = ["admin", "warden", "director"].includes(userRole);

        const sanitizedRooms = rooms.map((room) => {
            const obj = room.toObject();
            const isOwnRoom = userId && obj.occupants.some((o) => o._id.toString() === userId);
            if (!isStaff && !isOwnRoom) {
                obj.occupants = [];
                obj.allocationHistory = [];
            }
            return obj;
        });

        const totalRooms = sanitizedRooms.length;
        const totalCapacity = sanitizedRooms.reduce((sum, r) => sum + (r.capacity || 0), 0);
        const totalOccupiedBeds = sanitizedRooms.reduce((sum, r) => sum + (r.occupiedBeds || 0), 0);
        const availableRooms = sanitizedRooms.filter((r) => r.status === "available" && r.occupiedBeds < r.capacity).length;
        const occupiedRooms = sanitizedRooms.filter((r) => r.occupiedBeds > 0).length;
        const fullRooms = sanitizedRooms.filter((r) => r.status === "full" || r.occupiedBeds >= r.capacity).length;
        const maintenanceRooms = sanitizedRooms.filter((r) => r.status === "maintenance").length;

        return res.status(200).json({
            rooms: sanitizedRooms,
            canViewOccupants: isStaff,
            canManage: isStaff,
            summary: {
                totalRooms,
                availableRooms,
                occupiedRooms,
                fullRooms,
                maintenanceRooms,
                totalCapacity,
                totalOccupiedBeds
            }
        });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

// VACATE / REMOVE STUDENT FROM ROOM (STAFF)
const vacateRoom = async (req, res) => {
    try {
        const { roomId, studentId } = req.body || {};
        if (!roomId || !studentId) {
            return res.status(400).json({ message: "roomId and studentId are required" });
        }

        const [room, student] = await Promise.all([
            Room.findById(roomId),
            User.findById(studentId)
        ]);
        if (!room) return res.status(404).json({ message: "Room not found" });

        const wasOccupant = room.occupants.some((occ) => occ.toString() === studentId);
        if (!wasOccupant) {
            return res.status(400).json({ message: "Student is not allocated to this room" });
        }

        room.occupants = room.occupants.filter((occ) => occ.toString() !== studentId);
        room.occupiedBeds = room.occupants.length;
        if (room.status === "full" && room.occupiedBeds < room.capacity) {
            room.status = "available";
        }
        room.allocationHistory.push({
            student: studentId,
            studentName: student?.name || "Student",
            action: "vacated"
        });
        await room.save();

        if (student) {
            if (student.roomNumber === room.roomNumber) {
                student.roomNumber = "";
            }
            if (student.roomHistory && student.roomHistory.length > 0) {
                const last = student.roomHistory[student.roomHistory.length - 1];
                if (!last.vacatedAt && last.roomNumber === room.roomNumber) {
                    last.vacatedAt = new Date();
                }
            }
            await student.save();

            await sendInAppNotification({
                title: "Room Allocation Vacated",
                message: `You have been vacated from Room ${room.roomNumber} (${room.block}).`,
                category: "Room",
                priority: "Normal",
                targetRole: "student",
                recipient: student._id,
                author: req.user.id
            });
        }

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "ROOM_VACATED",
            category: "ROOM",
            details: `Vacated ${student?.name || studentId} from Room ${room.roomNumber}`,
            ipAddress: req.ip
        });

        return res.status(200).json({ message: "Student vacated from room successfully", room });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    createRoom,
    getRooms,
    getMyRoom,
    getGirlsHostelRooms,
    allocateRoom,
    vacateRoom,
    updateRoomStatus,
    requestRoomAllocation,
    getAllocationRequests,
    updateAllocationRequest
};
