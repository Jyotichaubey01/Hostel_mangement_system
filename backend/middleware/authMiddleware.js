const jwt = require("jsonwebtoken");

// Protect routes - verify JWT token
const protect = (req, res, next) => {
    console.log("AUTH HEADER:", req.headers.authorization);

    const authHeader = req.headers.authorization;

    // No Authorization header
    if (!authHeader) {
        return res.status(401).json({
            message: "Not authorized, no token"
        });
    }

    // Wrong Authorization format
    if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Invalid authorization format. Use Bearer <token>"
        });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Not authorized, no token"
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Attach user information to request
        req.user = decoded;

        next();
    } catch (error) {
        console.log("JWT Error:", error.message);

        return res.status(401).json({
            message: "Not authorized, invalid token"
        });
    }
};


// Allow admin, warden, and director
const staffOnly = (req, res, next) => {
    if (req.user && ["admin", "warden", "director"].includes(req.user.role)) {
        next();
    } else {
        return res.status(403).json({
            message: "Access denied, authorized staff only"
        });
    }
};

// Allow only admin users (backward compatible with warden and director)
const adminOnly = (req, res, next) => {
    if (req.user && ["admin", "warden", "director"].includes(req.user.role)) {
        next();
    } else {
        return res.status(403).json({
            message: "Access denied, admin only"
        });
    }
};

// Flexible role authorization
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Access denied, requires role: ${roles.join(" or ")}`
            });
        }
        next();
    };
};

// Optional auth - attaches req.user if a valid Bearer token is present, otherwise continues
const optionalProtect = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        req.user = null;
        return next();
    }
    const token = authHeader.split(" ")[1];
    if (!token) {
        req.user = null;
        return next();
    }
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        req.user = null;
    }
    next();
};

module.exports = {
    protect,
    optionalProtect,
    adminOnly,
    staffOnly,
    authorize
};