const express = require("express");
const router = express.Router();
const { protect, staffOnly } = require("../middleware/authMiddleware");
const {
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
} = require("../controllers/smartExtrasController");

router.get("/lost-found", protect, getLostFound);
router.post("/lost-found", protect, createLostFound);
router.put("/lost-found/:id", protect, updateLostFoundStatus);

router.get("/events", protect, getEvents);
router.post("/events", protect, staffOnly, createEvent);
router.delete("/events/:id", protect, staffOnly, deleteEvent);

router.get("/inventory", protect, staffOnly, getInventory);
router.post("/inventory", protect, staffOnly, createInventoryItem);
router.put("/inventory/:id", protect, staffOnly, updateInventoryItem);

router.post("/sos", protect, triggerSos);
router.get("/sos", protect, staffOnly, getSosAlerts);
router.put("/sos/:id", protect, staffOnly, updateSosStatus);

router.get("/search", protect, globalSearch);

module.exports = router;
