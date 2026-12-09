const express = require("express");
const router = express.Router();

const {
    createClaim,
    getMyClaims,
    getReceivedClaims,
    updateClaimStatus
} = require("../controllers/claimController");

const protect = require("../middleware/authMiddleware");

// All claim routes require authentication
router.use(protect);

// Submit a claim
router.post("/:itemId", createClaim);

// Get claims submitted by the logged-in user
router.get("/my", getMyClaims);

// Get claims received on items reported by the logged-in user
router.get("/received", getReceivedClaims);

// Update claim status
router.patch("/:claimId", updateClaimStatus);

module.exports = router;