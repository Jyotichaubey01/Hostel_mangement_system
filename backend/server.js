require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const seedDatabase = require("./config/seed");

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

const corsOriginHandler = (origin, callback) => {
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: corsOriginHandler,
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

app.set("io", io);

io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
    } catch {
        next(new Error("Invalid token"));
    }
});

io.on("connection", (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    if (["warden", "director", "admin"].includes(role)) {
        socket.join("staff");
    }
});

// Rate limiters
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    message: { message: "Too many authentication attempts, please try again later." }
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    message: { message: "Too many requests, please slow down." }
});

// ==========================================
// DATABASE CONNECTION & SEEDING
// ==========================================
(async () => {
    const connected = await connectDB();
    if (connected) {
        await seedDatabase();
    }
})();

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(cors({
    origin: corsOriginHandler,
    credentials: true
}));

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (profile photos & complaint images)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Apply general API rate limiter
app.use("/api", apiLimiter);

// Health check route (available even if DB is disconnected)
app.get("/api/health", (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? "ok" : "degraded",
        dbConnected,
        message: dbConnected
            ? "Backend and MongoDB Atlas are connected"
            : "Backend is running, but MongoDB Atlas is disconnected. Check IP whitelist or MONGO_URI."
    });
});

// Fail fast if MongoDB is disconnected instead of hanging 10s on Mongoose buffering
app.use("/api", (req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({
            message: "Database is disconnected. Whitelist your IP in MongoDB Atlas (Network Access -> Allow 0.0.0.0/0) and restart the backend."
        });
    }
    next();
});

// ==========================================
// ROUTES
// ==========================================

// Authentication
app.use("/api/auth", authLimiter, require("./routes/authRoutes"));

// Room Management
app.use("/api/rooms", require("./routes/roomRoutes"));

// Fee Management
app.use("/api/fees", require("./routes/feeRoutes"));

// Complaint Management
app.use("/api/complaints", require("./routes/complaintRoutes"));

// Leave Management
app.use("/api/leaves", require("./routes/leaveRoutes"));

// Visitor Management
app.use("/api/visitors", require("./routes/visitorRoutes"));

// Mess Management
app.use("/api/mess", require("./routes/messRoutes"));

// Student Attendance
app.use("/api/attendance", require("./routes/attendanceRoutes"));

// Notifications & Announcements
app.use("/api/notifications", require("./routes/notificationRoutes"));

// Dashboard Stats & Analytics
app.use("/api/stats", require("./routes/statsRoutes"));

// Hostel Information
app.use("/api/hostel", require("./routes/hostelRoutes"));

// Parent Portal
app.use("/api/parent", require("./routes/parentRoutes"));

// Audit Logs
app.use("/api/audit", require("./routes/auditRoutes"));

// AI Face Recognition & Entry/Exit Tracking
app.use("/api/face", require("./routes/faceRoutes"));

// Unique QR-Based Hostel Entry-Exit Visit Cycles
app.use("/api/visit-cycles", require("./routes/visitCycleRoutes"));

// Smart Extras (Lost & Found, Events, Inventory, SOS, Global Search)
app.use("/api/extras", require("./routes/smartExtrasRoutes"));

// StayWise Assistant AI Chatbot
app.use("/api/chatbot", require("./routes/chatbotRoutes"));

// ==========================================
// TEST & HEALTH ROUTES
// ==========================================
app.get("/api/health", (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? "ok" : "degraded",
        dbConnected,
        message: dbConnected
            ? "Backend and MongoDB Atlas are connected"
            : "Backend is running, but MongoDB Atlas is disconnected. Check IP whitelist or MONGO_URI."
    });
});
app.get("/", (req, res) => {
    res.status(200).json({
        message: "StayWise API is running"
    });
});

// ==========================================
// 404 ROUTE
// ==========================================
app.use((req, res) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// ==========================================
// ERROR HANDLER
// ==========================================
app.use((err, req, res, next) => {
    console.error("Server Error:", err);

    res.status(500).json({
        message: "Internal server error",
        error: err.message
    });
});

// ==========================================
// SERVER
// ==========================================
const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("======================================");
    console.log(`Server + Socket.IO running on 0.0.0.0:${PORT}`);
    console.log(`API URL: http://localhost:${PORT}`);
    console.log("======================================");
});