const express = require("express");
const router = express.Router();

const {
    createClaim,
    getMyClaims,
    updateClaimStatus
} = require("../controllers/claimController");

const protect = require("../middleware/authMiddleware");

// All claim routes require authentication
router.use(protect);

// Submit a claim
router.post("/:itemId", createClaim);

// Get logged-in user's claims
router.get("/my", getMyClaims);

// Update claim status
router.patch("/:claimId", updateClaimStatus);

module.exports = router;