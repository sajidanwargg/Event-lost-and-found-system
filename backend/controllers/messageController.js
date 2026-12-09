
const Message = require("../models/Message");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

// Send a message
const sendMessage = async (req, res) => {
    try {
        const { itemId, receiverId, claimId, content } = req.body;
        const currentUserId = req.user.userId;

        if (!itemId || !receiverId || !claimId || !content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required message details."
            });
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        const claim = await Claim.findById(claimId);

        if (!claim || claim.item.toString() !== itemId) {
            return res.status(404).json({
                success: false,
                message: "Valid claim not found for this item."
            });
        }

        if (["rejected", "cancelled"].includes(claim.status)) {
            return res.status(400).json({
                success: false,
                message: "Messaging is unavailable for this claim."
            });
        }

        const isOwner = claim.owner.toString() === currentUserId;
        const isClaimant = claim.claimant.toString() === currentUserId;

        if (!isOwner && !isClaimant) {
            return res.status(403).json({
                success: false,
                message: "You are not a participant in this claim."
            });
        }

        const otherParticipant = isOwner
            ? claim.claimant.toString()
            : claim.owner.toString();

        if (receiverId !== otherParticipant) {
            return res.status(403).json({
                success: false,
                message: "Invalid message recipient."
            });
        }

        const message = await Message.create({
            sender: currentUserId,
            receiver: receiverId,
            item: itemId,
            claim: claimId,
            content: content.trim()
        });

        res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            data: message
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to send message."
        });
    }
};

// Get conversation about an item
const getConversation = async (req, res) => {
    try {
        const { itemId, otherUserId } = req.params;
        const currentUserId = req.user.userId;

        const claim = await Claim.findOne({
            item: itemId,
            $or: [
                {
                    owner: currentUserId,
                    claimant: otherUserId
                },
                {
                    owner: otherUserId,
                    claimant: currentUserId
                }
            ],
            status: { $nin: ["rejected", "cancelled"] }
        });

        if (!claim) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this conversation."
            });
        }

        const messages = await Message.find({
            item: itemId,
            claim: claim._id,
            $or: [
                { sender: currentUserId, receiver: otherUserId },
                { sender: otherUserId, receiver: currentUserId }
            ]
        })
            .populate("sender", "name email")
            .populate("receiver", "name email")
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            totalMessages: messages.length,
            messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve conversation."
        });
    }
};

module.exports = {
    sendMessage,
    getConversation
};