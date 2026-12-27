const User = require("../models/User");
const Room = require("../models/Room");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Fee = require("../models/Fee");
const Complaint = require("../models/Complaint");
const Mess = require("../models/Mess");
const Notification = require("../models/Notification");
const HostelInfo = require("../models/HostelInfo");
const HostelStatus = require("../models/HostelStatus");
const Visitor = require("../models/Visitor");

const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const sanitizeUserInput = (text) => {
    return String(text || "")
        .replace(/[\u0000-\u001F\u007F]/g, " ")
        .trim()
        .slice(0, 1000);
};

// ==========================================
// 1. ROLE-BASED AUTHORIZED MONGODB CONTEXT
// ==========================================
const gatherAuthorizedContext = async (reqUser) => {
    const userId = reqUser.id;
    const role = reqUser.role;
    const todayName = DAYS_OF_WEEK[new Date().getDay()];

    const [profile, hostelInfo, todayMess] = await Promise.all([
        User.findById(userId).select("name email role studentId roomNumber block department year linkedStudent").lean(),
        HostelInfo.findOne().select("hostelName curfewTime messTimings helplinePhone helplineEmail rules").lean(),
        Mess.findOne({ day: todayName }).select("day breakfast lunch snacks dinner").lean()
    ]);

    if (role === "student") {
        const [room, attendanceList, leaves, fees, complaints, notices, hostelStatus] = await Promise.all([
            Room.findOne({ occupants: userId }).select("roomNumber block floor acType capacity occupiedBeds side view facilities").lean(),
            Attendance.find({ student: userId }).sort({ date: -1 }).limit(30).select("date status").lean(),
            Leave.find({ student: userId }).sort({ createdAt: -1 }).limit(5).select("leaveType fromDate toDate status destination").lean(),
            Fee.find({ student: userId }).sort({ dueDate: 1 }).select("feeType amount status dueDate receiptNumber").lean(),
            Complaint.find({ student: userId }).sort({ createdAt: -1 }).limit(5).select("title category priority status trackingId").lean(),
            Notification.find({ targetRole: { $in: ["all", "student"] } }).sort({ createdAt: -1 }).limit(5).select("title category priority createdAt").lean(),
            HostelStatus.findOne({ studentId: userId }).select("currentStatus lastEntryTime lastExitTime").lean()
        ]);

        const presentDays = attendanceList.filter((a) => a.status === "present").length;
        const totalDays = attendanceList.length;
        const attendancePct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

        const pendingFees = fees.filter((f) => f.status === "pending");
        const pendingFeeAmount = pendingFees.reduce((s, f) => s + (f.amount || 0), 0);

        return {
            role,
            profile,
            hostelInfo,
            todayMess,
            room,
            attendance: { totalDays, presentDays, percentage: attendancePct, recent: attendanceList.slice(0, 5) },
            leaves,
            fees: { totalCount: fees.length, pendingCount: pendingFees.length, pendingAmount: pendingFeeAmount, records: fees.slice(0, 5) },
            complaints,
            notices,
            gateStatus: hostelStatus?.currentStatus || "INSIDE"
        };
    }

    if (role === "warden") {
        const [
            totalStudents,
            rooms,
            pendingLeaves,
            pendingComplaints,
            outsideStatuses,
            insideCount,
            visitorsInside,
            overdueFees
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),
            Room.find().select("roomNumber block floor capacity occupiedBeds status").lean(),
            Leave.find({ status: "pending" }).populate("student", "name studentId roomNumber").sort({ createdAt: -1 }).limit(8).lean(),
            Complaint.find({ status: { $ne: "resolved" } }).sort({ createdAt: -1 }).limit(8).select("title category priority status roomNumber").lean(),
            HostelStatus.find({ currentStatus: "OUTSIDE" }).populate("studentId", "name studentId roomNumber").limit(10).lean(),
            HostelStatus.countDocuments({ currentStatus: "INSIDE" }),
            Visitor.countDocuments({ status: "Inside" }),
            Fee.find({ status: "pending" }).populate("student", "name studentId roomNumber").sort({ dueDate: 1 }).limit(8).lean()
        ]);

        const totalCapacity = rooms.reduce((s, r) => s + (r.capacity || 0), 0);
        const totalOccupied = rooms.reduce((s, r) => s + (r.occupiedBeds || 0), 0);
        const availableRooms = rooms.filter((r) => r.status === "available" && r.occupiedBeds < r.capacity).length;

        return {
            role,
            profile,
            hostelInfo,
            todayMess,
            summary: {
                totalStudents,
                totalRooms: rooms.length,
                availableRooms,
                totalCapacity,
                totalOccupied,
                insideCount,
                outsideCount: outsideStatuses.length,
                visitorsInside
            },
            outsideStudents: outsideStatuses.map((s) => ({
                name: s.studentId?.name || "Student",
                studentId: s.studentId?.studentId || "",
                roomNumber: s.studentId?.roomNumber || ""
            })),
            pendingLeaves: pendingLeaves.map((l) => ({
                student: l.student?.name || "Student",
                room: l.student?.roomNumber || "",
                type: l.leaveType,
                fromDate: l.fromDate,
                toDate: l.toDate
            })),
            pendingComplaints,
            overdueFees: overdueFees.map((f) => ({
                student: f.student?.name || "Student",
                amount: f.amount,
                feeType: f.feeType,
                dueDate: f.dueDate
            }))
        };
    }

    if (role === "director" || role === "admin") {
        const [
            totalStudents,
            totalWardens,
            rooms,
            pendingLeaves,
            pendingComplaints,
            fees,
            insideCount,
            outsideCount,
            attendanceRecords
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),
            User.countDocuments({ role: "warden" }),
            Room.find().select("roomNumber block capacity occupiedBeds status").lean(),
            Leave.countDocuments({ status: "pending" }),
            Complaint.countDocuments({ status: { $ne: "resolved" } }),
            Fee.find().select("amount status").lean(),
            HostelStatus.countDocuments({ currentStatus: "INSIDE" }),
            HostelStatus.countDocuments({ currentStatus: "OUTSIDE" }),
            Attendance.find().select("status").lean()
        ]);

        const totalCapacity = rooms.reduce((s, r) => s + (r.capacity || 0), 0);
        const totalOccupied = rooms.reduce((s, r) => s + (r.occupiedBeds || 0), 0);
        const availableRooms = rooms.filter((r) => r.status === "available" && r.occupiedBeds < r.capacity).length;
        const collectedFees = fees.filter((f) => f.status === "paid").reduce((s, f) => s + (f.amount || 0), 0);
        const pendingFeeAmount = fees.filter((f) => f.status === "pending").reduce((s, f) => s + (f.amount || 0), 0);
        const presentCount = attendanceRecords.filter((a) => a.status === "present").length;
        const attendanceRate = attendanceRecords.length > 0 ? Math.round((presentCount / attendanceRecords.length) * 100) : 0;

        return {
            role,
            profile,
            hostelInfo,
            todayMess,
            analytics: {
                totalStudents,
                totalWardens,
                totalRooms: rooms.length,
                availableRooms,
                totalCapacity,
                totalOccupied,
                occupancyRate: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
                pendingLeaves,
                pendingComplaints,
                collectedFees,
                pendingFeeAmount,
                insideCount,
                outsideCount,
                attendanceRate
            }
        };
    }

    // Parent or fallback
    return { role, profile, hostelInfo, todayMess };
};

// ==========================================
// 2. SMART NAVIGATION & ESCALATION ACTIONS
// ==========================================
const detectActions = (message, role) => {
    const q = message.toLowerCase();
    const actions = [];

    if (role === "student") {
        if (/(attendance|hajiri|present|absent)/.test(q)) {
            actions.push({ label: "Open Attendance", path: "/student/attendance", actionType: "navigate", requiresConfirm: false });
        }
        if (/(room|kamra|floor|bed|roommate)/.test(q)) {
            actions.push({ label: "Open My Room", path: "/student/room", actionType: "navigate", requiresConfirm: false });
        }
        if (/(map|girls hostel|mother teresa|floor map)/.test(q)) {
            actions.push({ label: "Open Floor Map", path: "/girls-hostel", actionType: "navigate", requiresConfirm: false });
        }
        if (/(leave|chutti|holiday|gate pass)/.test(q)) {
            actions.push({ label: "Open Leave Management", path: "/student/leaves", actionType: "navigate", requiresConfirm: false });
        }
        if (/(complaint|issue|problem|shikayat|repair)/.test(q)) {
            actions.push({ label: "Open Complaints", path: "/student/complaints", actionType: "navigate", requiresConfirm: false });
        }
        if (/(mess|food|menu|khana|breakfast|lunch|dinner)/.test(q)) {
            actions.push({ label: "Open Mess Menu", path: "/student/mess", actionType: "navigate", requiresConfirm: false });
        }
        if (/(fee|payment|dues|paisa|receipt)/.test(q)) {
            actions.push({ label: "Open Fees & Payments", path: "/student/fees", actionType: "navigate", requiresConfirm: false });
        }
        if (/(visitor|guest|mehmaan)/.test(q)) {
            actions.push({ label: "Open Visitor Requests", path: "/student/visitors", actionType: "navigate", requiresConfirm: false });
        }
    } else if (role === "warden") {
        if (/(leave|room|complaint|attendance|fee|outside|visitor|student)/.test(q)) {
            actions.push({ label: "Open Warden Desk", path: "/warden", actionType: "navigate", requiresConfirm: false });
        }
        if (/(map|girls hostel|floor)/.test(q)) {
            actions.push({ label: "Open Girls Hostel Map", path: "/girls-hostel", actionType: "navigate", requiresConfirm: false });
        }
    } else if (role === "director" || role === "admin") {
        if (/(report|analytics|fee|student|room|attendance|complaint|leave)/.test(q)) {
            actions.push({ label: "Open Executive Dashboard", path: "/director", actionType: "navigate", requiresConfirm: false });
        }
        if (/(map|girls hostel|floor)/.test(q)) {
            actions.push({ label: "Open Girls Hostel Map", path: "/girls-hostel", actionType: "navigate", requiresConfirm: false });
        }
    }

    if (/(warden|human|escalate|help me|contact|baat karni)/.test(q) && role === "student") {
        actions.push({
            label: "Escalate to Warden",
            path: "",
            actionType: "escalate",
            requiresConfirm: true
        });
    }

    return actions.slice(0, 2);
};

// ==========================================
// 3. EXTERNAL LLM CALL (GEMINI / OPENAI)
// ==========================================
const callExternalLLM = async (message, history, context) => {
    const systemPrompt = [
        "You are StayWise Assistant ('Your Hostel, Your Assistant!'), the official AI assistant for StayWise Smart Hostel Management.",
        "Be friendly, concise, accurate, and professional. Respond in the same language as the user (English, Hindi, or Hinglish).",
        "STRICT SECURITY RULES:",
        "1. Only use the AUTHORIZED_CONTEXT JSON below. Never invent student names, room numbers, fees, or statistics.",
        "2. Never reveal passwords, tokens, API keys, or data belonging to other users.",
        "3. Never claim you have modified database records (like approving leaves or paying fees); guide the user to the appropriate screen or ask for confirmation.",
        `USER_ROLE: ${context.role}`,
        `AUTHORIZED_CONTEXT: ${JSON.stringify(context)}`
    ].join("\n");

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
        const contents = [
            ...history.slice(-6).map((m) => ({
                role: m.role === "assistant" ? "model" : "user",
                parts: [{ text: m.text }]
            })),
            { role: "user", parts: [{ text: message }] }
        ];

        const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents,
                    generationConfig: { temperature: 0.4, maxOutputTokens: 350 }
                })
            }
        );

        if (resp.ok) {
            const data = await resp.json();
            const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (replyText) return { reply: replyText, mode: "ai" };
        }
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
        const messages = [
            { role: "system", content: systemPrompt },
            ...history.slice(-6).map((m) => ({ role: m.role, content: m.text })),
            { role: "user", content: message }
        ];

        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${openaiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages,
                temperature: 0.4,
                max_tokens: 350
            })
        });

        if (resp.ok) {
            const data = await resp.json();
            const replyText = data?.choices?.[0]?.message?.content?.trim();
            if (replyText) return { reply: replyText, mode: "ai" };
        }
    }

    return null;
};

// ==========================================
// 4. INTELLIGENT RULE-BASED FALLBACK
// ==========================================
const isHindiOrHinglish = (text) => {
    return /[\u0900-\u097F]|\b(mera|meri|kya|hai|kab|kitna|kitni|kaise|chutti|kamra|khana|aaj|batao|baki|karna|karni|baat|shikayat)\b/i.test(text);
};

const generateFallbackReply = (message, context) => {
    const q = message.toLowerCase();
    const hi = isHindiOrHinglish(message);
    const role = context.role;

    // Greetings
    if (/^(hi|hello|hey|namaste|hii|good morning|good evening)\b/i.test(q)) {
        const name = context.profile?.name || "there";
        return hi
            ? `Namaste ${name}! Main StayWise Assistant hoon. Aap mujhse room, attendance, mess menu, fees, leave ya complaints ke baare mein pooch sakte hain.`
            : `Hello ${name}! Welcome to StayWise Assistant. How can I help you with your hostel activities today?`;
    }

    // STUDENT QUERIES
    if (role === "student") {
        if (/(room|kamra|floor|bed|allocated|assigned)/.test(q)) {
            if (context.room) {
                const floorLabel = context.room.floor === 0 ? "Ground Floor" : `Floor ${context.room.floor}`;
                return hi
                    ? `Aapka assigned room **${context.room.roomNumber}** (${floorLabel}, ${context.room.block}) hai. Room type: ${context.room.acType || "Standard"}, Occupancy: ${context.room.occupiedBeds}/${context.room.capacity} beds.`
                    : `Your currently allocated room is **Room ${context.room.roomNumber}** (${floorLabel}, ${context.room.block}). Type: ${context.room.acType || "Standard"}, Occupancy: ${context.room.occupiedBeds}/${context.room.capacity} beds.`;
            }
            if (context.profile?.roomNumber) {
                return `Your profile lists Room **${context.profile.roomNumber}** (${context.profile.block || "Hostel"}). You can view full details or request a room in the My Room section.`;
            }
            return hi
                ? "Abhi aapko koi room assign nahi hua hai. Aap My Room ya Girls Hostel Floor Map se room request kar sakte hain."
                : "You do not have an allocated room yet. You can view availability and submit a request from the My Room or Floor Map section.";
        }

        if (/(attendance|hajiri|present|absent)/.test(q)) {
            const a = context.attendance;
            return hi
                ? `Aapki attendance **${a.percentage}%** hai (${a.presentDays} present / ${a.totalDays} total days). Current hostel gate status: **${context.gateStatus}**.`
                : `Your attendance is **${a.percentage}%** (${a.presentDays} present out of ${a.totalDays} recorded days). Your current gate status is **${context.gateStatus}**.`;
        }

        if (/(leave|chutti|gate pass)/.test(q)) {
            const latest = context.leaves?.[0];
            if (/apply|kaise|how|karna|karni/.test(q)) {
                return hi
                    ? "Leave apply karne ke liye **Leave Management** section kholein, dates aur reason bharein aur submit karein. Kya main aapke liye Leave page khol doon?"
                    : "You can apply for leave from the **Leave Management** section by selecting your dates, destination, and emergency contact. Would you like me to open it for you?";
            }
            if (latest) {
                return `Your latest leave request (${latest.leaveType} to ${latest.destination || "Home"}) is currently **${latest.status.toUpperCase()}**.`;
            }
            return "You have no recent leave applications. You can submit one anytime from the Leave Management section.";
        }

        if (/(mess|food|menu|khana|breakfast|lunch|dinner)/.test(q)) {
            const m = context.todayMess;
            if (m) {
                return hi
                    ? `Aaj (${m.day}) ka Mess Menu:\n• Breakfast: ${m.breakfast}\n• Lunch: ${m.lunch}\n• Snacks: ${m.snacks}\n• Dinner: ${m.dinner}`
                    : `Today's (${m.day}) Mess Menu:\n• Breakfast: ${m.breakfast}\n• Lunch: ${m.lunch}\n• Snacks: ${m.snacks}\n• Dinner: ${m.dinner}`;
            }
            return `Mess timings: ${context.hostelInfo?.messTimings || "Check the Mess Menu page for today's schedule."}`;
        }

        if (/(fee|payment|dues|paisa|baki|receipt)/.test(q)) {
            const f = context.fees;
            return hi
                ? `Aapki pending fee balance **₹${f.pendingAmount.toLocaleString()}** hai (${f.pendingCount} pending record(s)). Institute ERP ke through payment complete kar sakte hain.`
                : `Your pending fee balance is **₹${f.pendingAmount.toLocaleString()}** across ${f.pendingCount} pending record(s). Total fee records: ${f.totalCount}.`;
        }

        if (/(complaint|issue|problem|shikayat|repair)/.test(q)) {
            const openCount = context.complaints?.filter((c) => c.status !== "resolved").length || 0;
            const latest = context.complaints?.[0];
            return latest
                ? `You have ${openCount} active complaint(s). Latest: "${latest.title}" (${latest.category}) — Status: **${latest.status}**.`
                : "You have no submitted complaints. You can raise a new Electricity, Water, Wi-Fi, Cleaning, or Maintenance complaint in the Complaints section.";
        }

        if (/(notification|notice|announcement)/.test(q)) {
            const latest = context.notices?.[0];
            return latest
                ? `Latest notice: **${latest.title}** (${latest.category}). You have ${context.notices.length} recent notices.`
                : "There are no new announcements right now.";
        }
    }

    // WARDEN QUERIES
    if (role === "warden") {
        const s = context.summary || {};
        if (/(outside|bahar|gate|inside)/.test(q)) {
            const names = (context.outsideStudents || []).map((st) => `${st.name} (Room ${st.roomNumber || "N/A"})`).join(", ");
            return `Currently **${s.outsideCount || 0}** student(s) are OUTSIDE and **${s.insideCount || 0}** are INSIDE.${names ? ` Outside: ${names}.` : ""}`;
        }
        if (/(leave|pending|approval)/.test(q)) {
            return `There are **${context.pendingLeaves?.length || 0}** pending leave application(s) awaiting review. Please review and approve/reject them in the Warden Desk.`;
        }
        if (/(complaint|issue)/.test(q)) {
            return `There are **${context.pendingComplaints?.length || 0}** unresolved complaint(s) in the hostel.`;
        }
        if (/(fee|overdue|dues)/.test(q)) {
            return `There are **${context.overdueFees?.length || 0}** pending/overdue student fee record(s) listed in your Fee Status tab.`;
        }
        if (/(room|occupancy|available|summary|daily)/.test(q)) {
            return `Hostel Summary: ${s.totalStudents || 0} students, ${s.totalOccupied || 0}/${s.totalCapacity || 0} beds occupied across ${s.totalRooms || 0} rooms (${s.availableRooms || 0} available). Visitors inside: ${s.visitorsInside || 0}.`;
        }
    }

    // DIRECTOR / ADMIN QUERIES
    if (role === "director" || role === "admin") {
        const a = context.analytics || {};
        if (/(fee|collection|finance|revenue)/.test(q)) {
            return `Fee Summary: **₹${(a.collectedFees || 0).toLocaleString()}** collected, **₹${(a.pendingFeeAmount || 0).toLocaleString()}** pending across all students.`;
        }
        if (/(room|occupancy|available|capacity|student)/.test(q)) {
            return `Executive Summary: **${a.totalStudents || 0}** students, **${a.totalWardens || 0}** wardens, **${a.occupancyRate || 0}%** occupancy (${a.totalOccupied || 0}/${a.totalCapacity || 0} beds, ${a.availableRooms || 0} available rooms).`;
        }
        if (/(attendance|leave|complaint|outside|inside)/.test(q)) {
            return `Operations Overview: Attendance rate **${a.attendanceRate || 0}%**, **${a.insideCount || 0}** inside / **${a.outsideCount || 0}** outside, **${a.pendingLeaves || 0}** pending leaves, **${a.pendingComplaints || 0}** open complaints.`;
        }
    }

    // SHARED HOSTEL POLICIES, VISITOR, RULES, WARDEN CONTACT
    if (/(rule|regulation|curfew|timing|policy)/.test(q)) {
        const rules = (context.hostelInfo?.rules || []).slice(0, 3).join(" • ");
        return `Curfew Time: **${context.hostelInfo?.curfewTime || "09:30 PM"}**. Key rules: ${rules || "Carry your Institute ID card at all times and follow hostel timings."}`;
    }
    if (/(visitor|guest|mehmaan)/.test(q)) {
        return "Visitors are permitted in the reception lounge during approved hours with digital check-in/check-out and Warden approval via Visitor Management.";
    }
    if (/(warden|contact|helpline|escalate|admin)/.test(q)) {
        return `Hostel Helpline: ${context.hostelInfo?.helplinePhone || "+91 98765 00000"} | Email: ${context.hostelInfo?.helplineEmail || "parul.potlia@kit.ac.in"}. You can also click "Escalate to Warden" below if you need direct assistance.`;
    }
    if (/(facility|facilities|induction|washing|tv|garden|girls hostel)/.test(q)) {
        return "Mother Teresa Girls Hostel (138 capacity, KIT Campus) features an Induction cooktop, Recreational courtyard, Washing machine, Television, Female faculty accommodation, Mess, Girls Common Area, and Green Garden.";
    }

    return hi
        ? "Main StayWise Assistant hoon. Aap mujhse room details, attendance, leave status, aaj ka mess menu, fees, complaints ya hostel rules ke baare mein pooch sakte hain."
        : "I'm StayWise Assistant. You can ask me about your room allocation, attendance, leave applications, today's mess menu, fee balance, complaints, or hostel rules.";
};

// ==========================================
// 5. MAIN MESSAGE PROCESSOR
// ==========================================
const processChatMessage = async (reqUser, rawMessage, history = []) => {
    const message = sanitizeUserInput(rawMessage);
    const context = await gatherAuthorizedContext(reqUser);
    const actions = detectActions(message, reqUser.role);

    try {
        const llmResult = await callExternalLLM(message, history, context);
        if (llmResult && llmResult.reply) {
            return {
                reply: llmResult.reply,
                mode: "ai",
                actions
            };
        }
    } catch (err) {
        console.warn("StayWise AI fallback triggered:", err.message);
    }

    const fallbackReply = generateFallbackReply(message, context);
    return {
        reply: fallbackReply,
        mode: "fallback",
        actions
    };
};

module.exports = {
    processChatMessage
};
