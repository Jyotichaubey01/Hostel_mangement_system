const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/roomController");

const { protect, optionalProtect, staffOnly } = require("../middleware/authMiddleware");

router.get("/girls-hostel", optionalProtect, getGirlsHostelRooms);
router.get("/", protect, getRooms);
router.get("/my", protect, getMyRoom);
router.post("/request", protect, requestRoomAllocation);
router.get("/requests", protect, staffOnly, getAllocationRequests);
router.put("/requests/:id", protect, staffOnly, updateAllocationRequest);
router.post("/", protect, staffOnly, createRoom);
router.post("/allocate", protect, staffOnly, allocateRoom);
router.post("/vacate", protect, staffOnly, vacateRoom);
router.put("/:id/status", protect, staffOnly, updateRoomStatus);

module.exports = router;
