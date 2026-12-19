const express = require("express");
const router = express.Router();

const { getHostelInfo, updateHostelInfo, getGirlsHostelInfo } = require("../controllers/hostelController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/girls-hostel", getGirlsHostelInfo);
router.get("/", protect, getHostelInfo);
router.put("/", protect, authorize("director", "admin"), updateHostelInfo);

module.exports = router;
