const crypto = require("crypto");
const HostelVisitCycle = require("../models/HostelVisitCycle");
const HostelStatus = require("../models/HostelStatus");

// Student: get active/latest cycle and previous cycle history
const getMyVisitCycles = async (req, res) => {
    try {
        const cycles = await HostelVisitCycle.find({ studentId: req.user.id })
            .sort({ exitTime: -1 })
            .limit(50);

        const activeCycle = cycles.find(c => c.status === "PENDING_RETURN" || c.status === "OVERDUE") || null;
        const latestCompleted = !activeCycle ? (cycles.find(c => c.status === "COMPLETED") || null) : null;

        res.status(200).json({
            activeCycle,
            latestCycle: activeCycle || latestCompleted,
            history: cycles
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Staff (Warden / Director): list visit cycles with filters
const getAllVisitCycles = async (req, res) => {
    try {
        const { search = "", date = "", roomNumber = "", status = "" } = req.query;

        // Mark cycles older than 24h still PENDING_RETURN as OVERDUE
        const overdueCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
        await HostelVisitCycle.updateMany(
            { status: "PENDING_RETURN", exitTime: { $lt: overdueCutoff } },
            { $set: { status: "OVERDUE" } }
        );

        const filter = {};
        if (status) filter.status = status;
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(start);
            end.setDate(end.getDate() + 1);
            filter.exitTime = { $gte: start, $lt: end };
        }

        const [rawCycles, outsideStatuses] = await Promise.all([
            HostelVisitCycle.find(filter)
                .populate("studentId", "name email studentId roomNumber block phone")
                .sort({ exitTime: -1 })
                .limit(200),
            HostelStatus.find({ currentStatus: "OUTSIDE" }).populate("studentId", "name studentId roomNumber")
        ]);

        const cycles = rawCycles.filter(c => {
            const s = c.studentId;
            if (!s) return false;
            const matchSearch = !search ||
                s.name?.toLowerCase().includes(search.toLowerCase()) ||
                s.studentId?.toLowerCase().includes(search.toLowerCase()) ||
                c.cycleId?.toLowerCase().includes(search.toLowerCase());
            const matchRoom = !roomNumber || (s.roomNumber || "").toLowerCase().includes(roomNumber.toLowerCase());
            return matchSearch && matchRoom;
        });

        res.status(200).json({
            summary: {
                total: cycles.length,
                pendingReturn: cycles.filter(c => c.status === "PENDING_RETURN").length,
                completed: cycles.filter(c => c.status === "COMPLETED").length,
                overdue: cycles.filter(c => c.status === "OVERDUE").length,
                outsideCount: outsideStatuses.length
            },
            cycles
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Verify a QR token / cycleId (Staff or owning student only)
const verifyVisitCycleQR = async (req, res) => {
    try {
        const { cycleId } = req.params;
        const { token } = req.query;

        const cycle = await HostelVisitCycle.findOne({ cycleId })
            .populate("studentId", "name studentId roomNumber block");
        if (!cycle) {
            return res.status(404).json({ message: "Visit cycle not found" });
        }

        const isStaff = ["warden", "director", "admin"].includes(req.user.role);
        if (!isStaff && cycle.studentId?._id.toString() !== req.user.id) {
            return res.status(403).json({ message: "Access denied to this visit cycle QR" });
        }

        if (token) {
            const incomingHash = crypto.createHash("sha256").update(String(token)).digest("hex");
            if (incomingHash !== cycle.qrTokenHash) {
                return res.status(401).json({ message: "Invalid QR verification token" });
            }
        }

        res.status(200).json({
            verified: true,
            cycle: {
                cycleId: cycle.cycleId,
                status: cycle.status,
                exitTime: cycle.exitTime,
                entryTime: cycle.entryTime,
                student: cycle.studentId
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Director analytics for visit cycles
const getVisitCycleAnalytics = async (req, res) => {
    try {
        const [cycles, outsideCount] = await Promise.all([
            HostelVisitCycle.find().sort({ exitTime: 1 }),
            HostelStatus.countDocuments({ currentStatus: "OUTSIDE" })
        ]);

        const dailyMap = {};
        const monthlyMap = {};
        cycles.forEach(c => {
            const dKey = new Date(c.exitTime).toISOString().split("T")[0];
            if (!dailyMap[dKey]) dailyMap[dKey] = { date: dKey, total: 0, completed: 0, active: 0 };
            dailyMap[dKey].total += 1;
            if (c.status === "COMPLETED") dailyMap[dKey].completed += 1;
            else dailyMap[dKey].active += 1;

            const mKey = new Date(c.exitTime).toLocaleString("en-US", { month: "short", year: "2-digit" });
            if (!monthlyMap[mKey]) monthlyMap[mKey] = { month: mKey, total: 0, completed: 0 };
            monthlyMap[mKey].total += 1;
            if (c.status === "COMPLETED") monthlyMap[mKey].completed += 1;
        });

        res.status(200).json({
            activeCycles: cycles.filter(c => c.status === "PENDING_RETURN" || c.status === "OVERDUE").length,
            completedCycles: cycles.filter(c => c.status === "COMPLETED").length,
            overdueCycles: cycles.filter(c => c.status === "OVERDUE").length,
            outsideStudents: outsideCount,
            dailyTrends: Object.values(dailyMap).slice(-14),
            monthlyTrends: Object.values(monthlyMap)
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getMyVisitCycles,
    getAllVisitCycles,
    verifyVisitCycleQR,
    getVisitCycleAnalytics
};
