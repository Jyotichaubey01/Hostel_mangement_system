const express = require("express");
const router = express.Router();

const {
    createRoom,
    getRooms,
    getMyRoom,
    allocateRoom,
    requestRoomAllocation,
    getAllocationRequests,
    updateAllocationRequest
} = require("../controllers/roomController");

const { protect, adminOnly, staffOnly } = require("../middleware/authMiddleware");

// Get all rooms (Available to all logged in users)
router.get("/", protect, getRooms);

// Get student's allocated room
router.get("/my", protect, getMyRoom);

// Student request room allocation
router.post("/request", protect, requestRoomAllocation);

// Staff: view all room allocation requests
router.get("/requests", protect, staffOnly, getAllocationRequests);

// Staff: approve or reject allocation request
router.put("/requests/:id", protect, staffOnly, updateAllocationRequest);

// Create room — Admin/Warden only
router.post("/", protect, staffOnly, createRoom);

// Direct allocate room — Admin/Warden only
router.post("/allocate", protect, staffOnly, allocateRoom);

module.exports = router;
