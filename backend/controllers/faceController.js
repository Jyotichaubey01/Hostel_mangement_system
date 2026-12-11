const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const FaceProfile = require("../models/FaceProfile");
const HostelStatus = require("../models/HostelStatus");
const HostelVisitCycle = require("../models/HostelVisitCycle");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const HostelInfo = require("../models/HostelInfo");
const { logAudit, sendInAppNotification } = require("../utils/auditHelper");
const {
    encryptDescriptor,
    decryptDescriptor,
    isValidDescriptor,
    euclideanDistance
} = require("../utils/biometricCrypto");

const MATCH_THRESHOLD = 0.55;
const SCAN_COOLDOWN_MS = 60 * 1000; // 60 seconds cooldown between successful scans

// Get logged-in student's face registration status, hostel status, and recent entry/exit logs
const getMyFaceStatus = async (req, res) => {
    try {
        const studentId = req.user.id;
        const [profile, hostelStatus, logs] = await Promise.all([
            FaceProfile.findOne({ studentId }).select("-encryptedDescriptor"),
            HostelStatus.findOne({ studentId }),
            Attendance.find({
                student: studentId,
                eventType: { $in: ["ENTRY", "EXIT"] }
            }).sort({ timestamp: -1 }).limit(30)
        ]);

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayTimeline = logs.filter(l => new Date(l.timestamp) >= todayStart);

        res.status(200).json({
            registrationStatus: profile ? profile.registrationStatus : "NOT_REGISTERED",
            sampleCount: profile ? profile.sampleCount : 0,
            consentGiven: profile ? profile.consentGiven : false,
            registeredAt: profile ? profile.registeredAt : null,
            updatedAt: profile ? profile.updatedAt : null,
            hostelStatus: hostelStatus ? {
                currentStatus: hostelStatus.currentStatus,
                lastEntryTime: hostelStatus.lastEntryTime,
                lastExitTime: hostelStatus.lastExitTime
            } : {
                currentStatus: "INSIDE",
                lastEntryTime: null,
                lastExitTime: null
            },
            todayTimeline,
            history: logs
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Register or re-register student's face descriptors (encrypted at rest)
const registerFace = async (req, res) => {
    try {
        const { descriptors, consentGiven } = req.body;
        if (!consentGiven) {
            return res.status(400).json({ message: "Explicit student consent is required before registering biometric data." });
        }

        if (!Array.isArray(descriptors) || descriptors.length === 0 || descriptors.length > 10) {
            return res.status(400).json({ message: "Please provide between 1 and 10 valid face samples." });
        }

        const allValid = descriptors.every(d => isValidDescriptor(d));
        if (!allValid) {
            return res.status(400).json({ message: "Invalid face descriptor format." });
        }

        const encryptedDescriptor = encryptDescriptor(descriptors);
        const existing = await FaceProfile.findOne({ studentId: req.user.id });

        let profile;
        if (existing) {
            existing.encryptedDescriptor = encryptedDescriptor;
            existing.sampleCount = descriptors.length;
            existing.consentGiven = true;
            existing.consentTimestamp = new Date();
            existing.registrationStatus = "REGISTERED";
            profile = await existing.save();
        } else {
            profile = await FaceProfile.create({
                studentId: req.user.id,
                encryptedDescriptor,
                sampleCount: descriptors.length,
                consentGiven: true,
                consentTimestamp: new Date(),
                registrationStatus: "REGISTERED"
            });
        }

        await HostelStatus.findOneAndUpdate(
            { studentId: req.user.id },
            { $setOnInsert: { currentStatus: "INSIDE" } },
            { upsert: true, new: true }
        );

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: existing ? "FACE_REREGISTERED" : "FACE_REGISTERED",
            category: "FACE",
            details: `Registered ${descriptors.length} encrypted face samples`,
            ipAddress: req.ip
        });

        res.status(200).json({
            message: existing ? "Face re-registered successfully" : "Face registered successfully",
            registrationStatus: profile.registrationStatus,
            sampleCount: profile.sampleCount,
            registeredAt: profile.registeredAt
        });
    } catch (error) {
        res.status(500).json({ message: "Server error during face registration", error: error.message });
    }
};

// Delete student's biometric face data
const deleteFaceProfile = async (req, res) => {
    try {
        const deleted = await FaceProfile.findOneAndDelete({ studentId: req.user.id });
        if (!deleted) {
            return res.status(404).json({ message: "No face registration found to delete." });
        }

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "FACE_PROFILE_DELETED",
            category: "FACE",
            details: "Student deleted biometric face profile",
            ipAddress: req.ip
        });

        res.status(200).json({ message: "Face registration and biometric data deleted permanently." });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Verify live face descriptor on server and record ENTRY or EXIT
const verifyAndRecordEntryExit = async (req, res) => {
    try {
        const { descriptor, confirmed } = req.body;
        const studentId = req.user.id;

        if (!confirmed) {
            return res.status(400).json({ message: "Explicit user confirmation is required before submitting attendance." });
        }

        if (!isValidDescriptor(descriptor)) {
            return res.status(400).json({ message: "Valid 128-d face descriptor is required." });
        }

        const [profile, student, hostelInfo] = await Promise.all([
            FaceProfile.findOne({ studentId }).select("+encryptedDescriptor"),
            User.findById(studentId).select("name email studentId roomNumber block"),
            HostelInfo.findOne()
        ]);

        if (!profile || profile.registrationStatus !== "REGISTERED") {
            return res.status(404).json({ message: "Face is not registered. Please complete Face Registration first." });
        }

        // Cooldown check to prevent duplicate rapid scans
        const lastSuccess = await Attendance.findOne({
            student: studentId,
            eventType: { $in: ["ENTRY", "EXIT"] },
            verificationStatus: "SUCCESS"
        }).sort({ timestamp: -1 });

        if (lastSuccess && (Date.now() - new Date(lastSuccess.timestamp).getTime()) < SCAN_COOLDOWN_MS) {
            const waitSec = Math.ceil((SCAN_COOLDOWN_MS - (Date.now() - new Date(lastSuccess.timestamp).getTime())) / 1000);
            return res.status(429).json({
                message: `Duplicate scan prevented. Please wait ${waitSec}s before scanning again.`
            });
        }

        const storedDescriptors = decryptDescriptor(profile.encryptedDescriptor);
        const distances = storedDescriptors.map(sd => euclideanDistance(descriptor, sd));
        const minDistance = Number(Math.min(...distances).toFixed(4));

        const now = new Date();
        const todayDate = new Date(now);
        todayDate.setHours(0, 0, 0, 0);
        const timeString = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const io = req.app.get("io");

        if (minDistance > MATCH_THRESHOLD) {
            const failedLog = await Attendance.create({
                student: studentId,
                date: todayDate,
                status: "Present",
                eventType: "ENTRY",
                timestamp: now,
                checkInTime: timeString,
                verificationMethod: "FACE_RECOGNITION",
                verificationStatus: "FAILED",
                matchDistance: minDistance,
                failureReason: `Face mismatch (distance ${minDistance} > ${MATCH_THRESHOLD})`,
                deviceInfo: {
                    userAgent: req.headers["user-agent"] || "",
                    ipAddress: req.ip || ""
                }
            });

            await logAudit({
                actor: studentId,
                actorEmail: student?.email || "",
                actorRole: req.user.role,
                action: "FACE_VERIFICATION_FAILED",
                category: "ENTRY_EXIT",
                details: `Mismatch distance ${minDistance}`,
                ipAddress: req.ip
            });

            if (io) {
                io.to("staff").emit("face_verification_failed", {
                    studentName: student?.name,
                    roomNumber: student?.roomNumber || "N/A",
                    distance: minDistance,
                    timestamp: now
                });
            }

            return res.status(401).json({
                message: "Face verification failed: captured face does not match your registered profile.",
                matchDistance: minDistance,
                logId: failedLog._id
            });
        }

        // Determine next valid action and atomically update HostelStatus + Attendance + HostelVisitCycle
        const session = await mongoose.startSession();
        let eventType;
        let newStatus;
        let isLateEntry = false;
        let record;
        let visitCycle = null;

        try {
            await session.withTransaction(async () => {
                let statusDoc = await HostelStatus.findOne({ studentId }).session(session);
                if (!statusDoc) {
                    const created = await HostelStatus.create([{ studentId, currentStatus: "INSIDE" }], { session });
                    statusDoc = created[0];
                }

                eventType = statusDoc.currentStatus === "INSIDE" ? "EXIT" : "ENTRY";
                newStatus = eventType === "EXIT" ? "OUTSIDE" : "INSIDE";
                isLateEntry = eventType === "ENTRY" && (now.getHours() > 21 || (now.getHours() === 21 && now.getMinutes() >= 30));

                if (eventType === "EXIT") {
                    const existingPending = await HostelVisitCycle.findOne({
                        studentId,
                        status: "PENDING_RETURN"
                    }).session(session);
                    if (existingPending) {
                        const dupErr = new Error("An active PENDING_RETURN visit cycle already exists for this student.");
                        dupErr.statusCode = 409;
                        throw dupErr;
                    }
                    statusDoc.currentStatus = "OUTSIDE";
                    statusDoc.lastExitTime = now;
                } else {
                    statusDoc.currentStatus = "INSIDE";
                    statusDoc.lastEntryTime = now;
                }
                await statusDoc.save({ session });

                const createdRec = await Attendance.create([{
                    student: studentId,
                    date: todayDate,
                    status: eventType === "EXIT" ? "Exited" : (isLateEntry ? "Late" : "Present"),
                    checkInTime: timeString,
                    remarks: isLateEntry ? "Late Entry after curfew" : `Face ${eventType} verified`,
                    eventType,
                    timestamp: now,
                    verificationMethod: "FACE_RECOGNITION",
                    verificationStatus: "SUCCESS",
                    matchDistance: minDistance,
                    deviceInfo: {
                        userAgent: req.headers["user-agent"] || "",
                        ipAddress: req.ip || ""
                    }
                }], { session });
                record = createdRec[0];

                if (eventType === "EXIT") {
                    const cycleId = `CYC-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
                    const qrToken = jwt.sign(
                        { cycleId, type: "HOSTEL_VISIT_CYCLE" },
                        process.env.JWT_SECRET,
                        { expiresIn: "30d" }
                    );
                    const qrTokenHash = crypto.createHash("sha256").update(qrToken).digest("hex");
                    const qrPayload = JSON.stringify({
                        cycleId,
                        token: qrToken,
                        verifyPath: `/api/visit-cycles/verify/${cycleId}`
                    });

                    const createdCycle = await HostelVisitCycle.create([{
                        studentId,
                        cycleId,
                        qrTokenHash,
                        qrPayload,
                        exitAttendanceId: record._id,
                        exitTime: now,
                        status: "PENDING_RETURN"
                    }], { session });
                    visitCycle = createdCycle[0];
                } else {
                    const pendingCycle = await HostelVisitCycle.findOne({
                        studentId,
                        status: { $in: ["PENDING_RETURN", "OVERDUE"] }
                    }).sort({ exitTime: -1 }).session(session);

                    if (pendingCycle) {
                        pendingCycle.entryAttendanceId = record._id;
                        pendingCycle.entryTime = now;
                        pendingCycle.status = "COMPLETED";
                        visitCycle = await pendingCycle.save({ session });
                    }
                }
            });
        } catch (txErr) {
            if (txErr.statusCode === 409) {
                return res.status(409).json({ message: txErr.message });
            }
            throw txErr;
        } finally {
            await session.endSession();
        }

        const roomLabel = student?.roomNumber ? student.roomNumber : "Unassigned";
        const cycleSuffix = visitCycle ? ` Visit Cycle ID: ${visitCycle.cycleId}.` : "";
        const notifMessage = eventType === "EXIT"
            ? `Student ${student?.name} has left the hostel.${cycleSuffix}`
            : `Student ${student?.name} has returned to the hostel.${cycleSuffix}`;

        await sendInAppNotification({
            title: isLateEntry ? `Late Entry Alert: ${student?.name}` : `Hostel ${eventType}: ${student?.name}`,
            message: notifMessage,
            category: "Attendance",
            priority: isLateEntry ? "Urgent" : "Normal",
            targetRole: "warden",
            author: studentId
        });

        if (io) {
            io.to("staff").emit("entry_exit_event", {
                id: record._id,
                studentId,
                studentName: student?.name,
                rollId: student?.studentId,
                roomNumber: roomLabel,
                eventType,
                newStatus,
                cycleId: visitCycle?.cycleId || null,
                cycleStatus: visitCycle?.status || null,
                isLateEntry,
                timeString,
                timestamp: now,
                message: notifMessage
            });
        }

        await logAudit({
            actor: studentId,
            actorEmail: student?.email || "",
            actorRole: req.user.role,
            action: `HOSTEL_${eventType}`,
            category: "ENTRY_EXIT",
            details: `${notifMessage} (distance ${minDistance})`,
            ipAddress: req.ip
        });

        res.status(200).json({
            message: eventType === "EXIT" ? "Exit recorded successfully" : "Welcome back! Entry recorded successfully",
            eventType,
            newStatus,
            isLateEntry,
            timestamp: now,
            timeString,
            matchDistance: minDistance,
            record,
            visitCycle
        });
    } catch (error) {
        console.error("Face Verify Error:", error);
        res.status(500).json({ message: "Server error during face verification", error: error.message });
    }
};

// Secure manual fallback when face recognition fails
const submitManualFallback = async (req, res) => {
    try {
        const { reason, requestedEvent } = req.body;
        const studentId = req.user.id;
        const student = await User.findById(studentId).select("name studentId roomNumber");
        const now = new Date();
        const todayDate = new Date(now);
        todayDate.setHours(0, 0, 0, 0);
        const timeString = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        const record = await Attendance.create({
            student: studentId,
            date: todayDate,
            status: "Present",
            checkInTime: timeString,
            remarks: reason || "Manual fallback requested after face verification issue",
            eventType: ["ENTRY", "EXIT"].includes(requestedEvent) ? requestedEvent : "ENTRY",
            timestamp: now,
            verificationMethod: "MANUAL_FALLBACK",
            verificationStatus: "PENDING_REVIEW",
            deviceInfo: {
                userAgent: req.headers["user-agent"] || "",
                ipAddress: req.ip || ""
            }
        });

        await sendInAppNotification({
            title: `Manual Attendance Verification Needed: ${student?.name}`,
            message: `${student?.name} (Room ${student?.roomNumber || "N/A"}) requested manual ${record.eventType} verification at ${timeString}. Reason: ${record.remarks}`,
            category: "Attendance",
            priority: "Important",
            targetRole: "warden",
            author: studentId
        });

        const io = req.app.get("io");
        if (io) {
            io.to("staff").emit("manual_fallback_request", {
                id: record._id,
                studentName: student?.name,
                roomNumber: student?.roomNumber || "N/A",
                eventType: record.eventType,
                reason: record.remarks,
                timestamp: now
            });
        }

        res.status(201).json({
            message: "Manual fallback request submitted for Warden verification.",
            record
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Warden & Director: Live Entry/Exit Activity, Inside/Outside Lists, Failed Attempts, Late Alerts
const getHostelEntryExitLogs = async (req, res) => {
    try {
        const { date, studentId } = req.query;
        const filter = { eventType: { $in: ["ENTRY", "EXIT"] } };

        if (studentId) filter.student = studentId;
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(start);
            end.setDate(end.getDate() + 1);
            filter.timestamp = { $gte: start, $lt: end };
        }

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const [logs, statuses, registeredCount, allStudents] = await Promise.all([
            Attendance.find(filter)
                .populate("student", "name email studentId roomNumber block phone")
                .sort({ timestamp: -1 })
                .limit(200),
            HostelStatus.find().populate("studentId", "name email studentId roomNumber block phone"),
            FaceProfile.countDocuments({ registrationStatus: "REGISTERED" }),
            User.countDocuments({ role: "student" })
        ]);

        const insideStudents = statuses.filter(s => s.currentStatus === "INSIDE" && s.studentId);
        const outsideStudents = statuses.filter(s => s.currentStatus === "OUTSIDE" && s.studentId);

        const todayLogs = logs.filter(l => new Date(l.timestamp) >= todayStart && l.verificationStatus === "SUCCESS");
        const todayEntries = todayLogs.filter(l => l.eventType === "ENTRY").length;
        const todayExits = todayLogs.filter(l => l.eventType === "EXIT").length;
        const failedAttempts = logs.filter(l => l.verificationStatus === "FAILED");
        const lateEntries = logs.filter(l => l.status === "Late" && l.eventType === "ENTRY");

        res.status(200).json({
            summary: {
                totalStudents: allStudents,
                registeredFaces: registeredCount,
                insideCount: insideStudents.length,
                outsideCount: outsideStudents.length,
                todayEntries,
                todayExits,
                failedCount: failedAttempts.length,
                lateCount: lateEntries.length
            },
            insideStudents,
            outsideStudents,
            failedAttempts,
            lateEntries,
            logs
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Director: Monthly Entry/Exit Analytics
const getDirectorEntryExitAnalytics = async (req, res) => {
    try {
        const [logs, statuses, registeredFaces, totalStudents] = await Promise.all([
            Attendance.find({ eventType: { $in: ["ENTRY", "EXIT"] }, verificationStatus: "SUCCESS" }).sort({ timestamp: 1 }),
            HostelStatus.find(),
            FaceProfile.countDocuments({ registrationStatus: "REGISTERED" }),
            User.countDocuments({ role: "student" })
        ]);

        const monthMap = {};
        logs.forEach(l => {
            const label = new Date(l.timestamp).toLocaleString("en-US", { month: "short", year: "2-digit" });
            if (!monthMap[label]) monthMap[label] = { month: label, entries: 0, exits: 0 };
            if (l.eventType === "ENTRY") monthMap[label].entries += 1;
            else if (l.eventType === "EXIT") monthMap[label].exits += 1;
        });

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayLogs = logs.filter(l => new Date(l.timestamp) >= todayStart);

        res.status(200).json({
            totalRegisteredStudents: totalStudents,
            faceRegisteredCount: registeredFaces,
            insideCount: statuses.filter(s => s.currentStatus === "INSIDE").length,
            outsideCount: statuses.filter(s => s.currentStatus === "OUTSIDE").length,
            todayEntries: todayLogs.filter(l => l.eventType === "ENTRY").length,
            todayExits: todayLogs.filter(l => l.eventType === "EXIT").length,
            monthlyTrends: Object.values(monthMap)
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getMyFaceStatus,
    registerFace,
    deleteFaceProfile,
    verifyAndRecordEntryExit,
    submitManualFallback,
    getHostelEntryExitLogs,
    getDirectorEntryExitAnalytics
};
