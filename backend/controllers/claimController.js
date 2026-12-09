const Claim = require("../models/Claim");
const Item = require("../models/Item");

// Create a claim
const createClaim = async (req, res) => {
    try {
        const { description } = req.body;
        const itemId = req.params.itemId;

        if (!description || !description.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a claim description."
            });
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        if (item.type !== "found") {
            return res.status(400).json({
                success: false,
                message: "Claims can only be submitted for found items."
            });
        }

        if (item.reporter.toString() === req.user.userId) {
            return res.status(403).json({
                success: false,
                message: "You cannot claim your own reported item."
            });
        }

        if (item.status !== "open") {
            return res.status(400).json({
                success: false,
                message: "This item is no longer available for claims."
            });
        }

        const existingClaim = await Claim.findOne({
            item: itemId,
            claimant: req.user.userId,
            status: "pending"
        });

        if (existingClaim) {
            return res.status(409).json({
                success: false,
                message: "You already have a pending claim for this item."
            });
        }

        const claim = await Claim.create({
            item: itemId,
            claimant: req.user.userId,
            owner: item.reporter,
            description: description.trim()
        });

        res.status(201).json({
            success: true,
            message: "Claim submitted successfully.",
            claim
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to submit claim."
        });
    }
};

// Get claims submitted by the logged-in user
const getMyClaims = async (req, res) => {
    try {
        const claims = await Claim.find({
            claimant: req.user.userId
        })
            .populate("item")
            .populate("owner", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve your claims."
        });
    }
};

// Get claims received by the logged-in item owner
const getReceivedClaims = async (req, res) => {
    try {
        const claims = await Claim.find({
            owner: req.user.userId
        })
            .populate("item")
            .populate("claimant", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve received claims."
        });
    }
};

// Approve, reject, or cancel a claim
const updateClaimStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "approved",
            "rejected",
            "cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim status."
            });
        }

        const claim = await Claim.findById(req.params.claimId);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found."
            });
        }

        const userId = req.user.userId;

        const isOwner = claim.owner.toString() === userId;
        const isClaimant = claim.claimant.toString() === userId;

        if (status === "cancelled") {
            if (!isClaimant) {
                return res.status(403).json({
                    success: false,
                    message: "Only the claimant can cancel this claim."
                });
            }
        } else if (!isOwner) {
            return res.status(403).json({
                success: false,
                message: "Only the item owner can approve or reject claims."
            });
        }

        if (claim.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This claim has already been processed."
            });
        }

        if (status === "approved") {
            const item = await Item.findById(claim.item);

            if (!item || item.status !== "open") {
                return res.status(400).json({
                    success: false,
                    message: "This item is no longer available."
                });
            }

            const anotherApprovedClaim = await Claim.findOne({
                item: claim.item,
                status: "approved"
            });

            if (anotherApprovedClaim) {
                return res.status(409).json({
                    success: false,
                    message: "Another claim has already been approved."
                });
            }

            claim.status = "approved";
            await claim.save();

            item.status = "claimed";
            await item.save();

            // Reject other pending claims for this item
            await Claim.updateMany(
                {
                    item: claim.item,
                    _id: { $ne: claim._id },
                    status: "pending"
                },
                {
                    $set: { status: "rejected" }
                }
            );

        } else {
            claim.status = status;
            await claim.save();
        }

        res.status(200).json({
            success: true,
            message: `Claim ${status} successfully.`,
            claim
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update claim."
        });
    }
};

module.exports = {
    createClaim,
    getMyClaims,
    getReceivedClaims,
    updateClaimStatus
};