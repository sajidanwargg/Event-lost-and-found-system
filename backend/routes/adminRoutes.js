const express = require("express");
const router = express.Router();

const {
    getDashboardStats
} = require("../controllers/adminController");

const protect = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

// All admin routes require administrator authentication
router.use(protect, admin);

// Dashboard statistics
router.get("/stats", getDashboardStats);

module.exports = router;