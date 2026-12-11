const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB connected successfully");
        return true;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        console.warn("Notice: Server running, but MongoDB connection is pending. Please ensure your IP is whitelisted on MongoDB Atlas (Network Access -> Allow 0.0.0.0/0).");
        return false;
    }
};

module.exports = connectDB;