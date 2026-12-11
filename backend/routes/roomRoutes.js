const express = require("express");
const router = express.Router();

const {
    createRoom,
    getRooms,
    getMyRoom,
    allocateRoom,
    updateRoomStatus,
    requestRoomAllocation,
    getAllocationRequests,
    updateAllocationRequest
} = require("../controllers/roomController");

const { protect, staffOnly } = require("../middleware/authMiddleware");

router.get("/", protect, getRooms);
router.get("/my", protect, getMyRoom);
router.post("/request", protect, requestRoomAllocation);
router.get("/requests", protect, staffOnly, getAllocationRequests);
router.put("/requests/:id", protect, staffOnly, updateAllocationRequest);
router.post("/", protect, staffOnly, createRoom);
router.post("/allocate", protect, staffOnly, allocateRoom);
router.put("/:id/status", protect, staffOnly, updateRoomStatus);

module.exports = router;
