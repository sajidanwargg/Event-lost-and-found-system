const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const Message = require("../models/Message");

// Get admin dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const [
            totalUsers,
            totalItems,
            lostItems,
            foundItems,
            openItems,
            resolvedItems,
            totalClaims,
            pendingClaims,
            totalMessages
        ] = await Promise.all([
            User.countDocuments(),
            Item.countDocuments(),
            Item.countDocuments({ type: "lost" }),
            Item.countDocuments({ type: "found" }),
            Item.countDocuments({ status: "open" }),
            Item.countDocuments({ status: "resolved" }),
            Claim.countDocuments(),
            Claim.countDocuments({ status: "pending" }),
            Message.countDocuments()
        ]);

        res.status(200).json({
            success: true,
            statistics: {
                totalUsers,
                totalItems,
                lostItems,
                foundItems,
                openItems,
                resolvedItems,
                totalClaims,
                pendingClaims,
                totalMessages
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard statistics."
        });
    }
};

module.exports = {
    getDashboardStats
};