const LostFound = require("../models/LostFound");
const HostelEvent = require("../models/HostelEvent");
const Inventory = require("../models/Inventory");
const SosAlert = require("../models/SosAlert");
const User = require("../models/User");
const Room = require("../models/Room");
const Notification = require("../models/Notification");
const Complaint = require("../models/Complaint");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");

// ==========================================
// LOST & FOUND
// ==========================================
const getLostFound = async (req, res) => {
    try {
        const items = await LostFound.find()
            .populate("reportedBy", "name studentId roomNumber block")
            .populate("claimedBy", "name studentId")
            .sort({ createdAt: -1 });
        res.status(200).json({ count: items.length, items });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const createLostFound = async (req, res) => {
    try {
        const { type, title, description, location, category, contactInfo } = req.body || {};
        if (!type || !title || !description) {
            return res.status(400).json({ message: "type, title, and description are required" });
        }
        const item = await LostFound.create({
            type,
            title,
            description,
            location: location || "Hostel Campus",
            category: category || "Other",
            contactInfo: contactInfo || "",
            reportedBy: req.user.id
        });
        const populated = await item.populate("reportedBy", "name studentId roomNumber block");
        res.status(201).json({ message: "Lost & Found item posted", item: populated });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateLostFoundStatus = async (req, res) => {
    try {
        const { status } = req.body || {};
        if (!["open", "claimed", "resolved"].includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }
        const item = await LostFound.findById(req.params.id);
        if (!item) return res.status(404).json({ message: "Item not found" });

        const isStaff = ["admin", "warden", "director"].includes(req.user.role);
        if (!isStaff && item.reportedBy.toString() !== req.user.id && status !== "claimed") {
            return res.status(403).json({ message: "Not authorized to update this item" });
        }

        item.status = status;
        if (status === "claimed") item.claimedBy = req.user.id;
        await item.save();
        res.status(200).json({ message: "Item updated", item });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ==========================================
// HOSTEL EVENTS
// ==========================================
const getEvents = async (req, res) => {
    try {
        const events = await HostelEvent.find().sort({ eventDate: 1 });
        res.status(200).json({ count: events.length, events });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const createEvent = async (req, res) => {
    try {
        const { title, description, eventDate, timeSlot, venue, category, hostelScope } = req.body || {};
        if (!title || !eventDate) {
            return res.status(400).json({ message: "title and eventDate are required" });
        }
        const event = await HostelEvent.create({
            title,
            description: description || "",
            eventDate,
            timeSlot: timeSlot || "05:00 PM",
            venue: venue || "Recreational Courtyard",
            category: category || "General",
            hostelScope: hostelScope || "All Hostels",
            createdBy: req.user.id
        });
        await sendInAppNotification({
            title: `Upcoming Event: ${title}`,
            message: `${title} scheduled on ${new Date(eventDate).toLocaleDateString()} at ${event.venue}.`,
            category: "General",
            priority: "Normal",
            targetRole: "all",
            author: req.user.id
        });
        res.status(201).json({ message: "Event created", event });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const deleteEvent = async (req, res) => {
    try {
        const event = await HostelEvent.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found" });
        res.status(200).json({ message: "Event deleted" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ==========================================
// INVENTORY MANAGEMENT
// ==========================================
const getInventory = async (req, res) => {
    try {
        const items = await Inventory.find().sort({ hostelName: 1, roomNumber: 1, itemName: 1 });
        res.status(200).json({ count: items.length, items });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const createInventoryItem = async (req, res) => {
    try {
        const { itemName, category, hostelName, roomNumber, quantity, condition, notes } = req.body || {};
        if (!itemName) return res.status(400).json({ message: "itemName is required" });

        const item = await Inventory.create({
            itemName,
            category: category || "Furniture",
            hostelName: hostelName || "Mother Teresa Girls Hostel",
            roomNumber: roomNumber || "Common Area",
            quantity: Number(quantity) || 1,
            condition: condition || "Good",
            notes: notes || "",
            lastVerifiedAt: new Date()
        });
        res.status(201).json({ message: "Inventory item added", item });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateInventoryItem = async (req, res) => {
    try {
        const { quantity, condition, notes } = req.body || {};
        const item = await Inventory.findById(req.params.id);
        if (!item) return res.status(404).json({ message: "Inventory item not found" });

        if (quantity !== undefined) item.quantity = Number(quantity);
        if (condition) item.condition = condition;
        if (notes !== undefined) item.notes = notes;
        item.lastVerifiedAt = new Date();
        await item.save();
        res.status(200).json({ message: "Inventory updated", item });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ==========================================
// EMERGENCY SOS
// ==========================================
const triggerSos = async (req, res) => {
    try {
        const { message, location } = req.body || {};
        const student = await User.findById(req.user.id).select("name studentId phone roomNumber block emergencyContact");
        if (!student) return res.status(404).json({ message: "Student not found" });

        const alert = await SosAlert.create({
            student: student._id,
            message: message || "Emergency SOS triggered by student!",
            location: location || (student.roomNumber ? `Room ${student.roomNumber} (${student.block || "Hostel"})` : "Hostel Campus"),
            roomNumber: student.roomNumber || "",
            block: student.block || ""
        });

        const payload = {
            _id: alert._id,
            studentName: student.name,
            studentId: student.studentId,
            phone: student.phone,
            emergencyContact: student.emergencyContact,
            roomNumber: student.roomNumber || "Unassigned",
            block: student.block || "Hostel",
            location: alert.location,
            message: alert.message,
            createdAt: alert.createdAt
        };

        const io = req.app.get("io");
        if (io) {
            io.to("staff").emit("sos_alert", payload);
        }

        await sendInAppNotification({
            title: `🚨 EMERGENCY SOS: ${student.name}`,
            message: `${student.name} (${student.studentId || "Resident"}) in Room ${student.roomNumber || "N/A"} (${student.block || "Hostel"}) triggered an SOS: ${alert.message}`,
            category: "Emergency",
            priority: "Urgent",
            targetRole: "warden",
            author: req.user.id
        });

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "SOS_TRIGGERED",
            category: "SECURITY",
            details: `Emergency SOS by ${student.name} (Room ${student.roomNumber || "N/A"})`,
            ipAddress: req.ip
        });

        res.status(201).json({ message: "Emergency SOS alert dispatched to hostel staff!", alert: payload });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const getSosAlerts = async (req, res) => {
    try {
        const alerts = await SosAlert.find()
            .populate("student", "name studentId phone roomNumber block emergencyContact")
            .populate("acknowledgedBy", "name role")
            .sort({ createdAt: -1 })
            .limit(30);
        res.status(200).json({ count: alerts.length, alerts });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateSosStatus = async (req, res) => {
    try {
        const { status } = req.body || {};
        if (!["acknowledged", "resolved"].includes(status)) {
            return res.status(400).json({ message: "Status must be acknowledged or resolved" });
        }
        const alert = await SosAlert.findById(req.params.id);
        if (!alert) return res.status(404).json({ message: "SOS alert not found" });

        alert.status = status;
        alert.acknowledgedBy = req.user.id;
        if (status === "resolved") alert.resolvedAt = new Date();
        await alert.save();
        res.status(200).json({ message: `SOS marked as ${status}`, alert });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// ==========================================
// GLOBAL SEARCH
// ==========================================
const globalSearch = async (req, res) => {
    try {
        const q = (req.query.q || "").trim();
        if (!q || q.length < 2) {
            return res.status(200).json({ results: { rooms: [], notices: [], events: [], students: [], complaints: [] } });
        }
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        const isStaff = ["admin", "warden", "director"].includes(req.user.role);

        const [rooms, notices, events, students, complaints] = await Promise.all([
            Room.find({ $or: [{ roomNumber: regex }, { block: regex }] }).select("roomNumber block floor status capacity occupiedBeds").limit(6),
            Notification.find({ $or: [{ title: regex }, { message: regex }] }).select("title category priority createdAt").limit(5),
            HostelEvent.find({ $or: [{ title: regex }, { venue: regex }] }).select("title eventDate venue category").limit(5),
            isStaff
                ? User.find({ role: "student", $or: [{ name: regex }, { email: regex }, { studentId: regex }, { roomNumber: regex }] })
                    .select("name email studentId roomNumber block")
                    .limit(6)
                : Promise.resolve([]),
            isStaff
                ? Complaint.find({ $or: [{ title: regex }, { category: regex }, { trackingId: regex }] })
                    .select("title category status priority trackingId")
                    .limit(5)
                : Complaint.find({ student: req.user.id, $or: [{ title: regex }, { category: regex }] })
                    .select("title category status priority")
                    .limit(5)
        ]);

        res.status(200).json({
            results: { rooms, notices, events, students, complaints }
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getLostFound,
    createLostFound,
    updateLostFoundStatus,
    getEvents,
    createEvent,
    deleteEvent,
    getInventory,
    createInventoryItem,
    updateInventoryItem,
    triggerSos,
    getSosAlerts,
    updateSosStatus,
    globalSearch
};
