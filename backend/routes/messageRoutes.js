const express = require("express");
const router = express.Router();

const {
    sendMessage,
    getConversation
} = require("../controllers/messageController");

const protect = require("../middleware/authMiddleware");

// All messaging routes require authentication
router.use(protect);

// Send a message
router.post("/", sendMessage);

// Get conversation about an item
router.get("/item/:itemId/:otherUserId", getConversation);

module.exports = router;