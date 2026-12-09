const Message = require("../models/Message");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

// Check whether a user is involved with an item
const isItemParticipant = async (itemId, userId) => {
    const item = await Item.findById(itemId);

    if (!item) {
        return false;
    }

    if (item.reporter.toString() === userId) {
        return true;
    }

    const claim = await Claim.findOne({
        item: itemId,
        claimant: userId
    });

    return Boolean(claim);
};

// Send a message
const sendMessage = async (req, res) => {
    try {
        const { receiverId, itemId, claimId, content } = req.body;

        if (!receiverId || !itemId || !content || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide receiver, item, and message content."
            });
        }

        if (receiverId === req.user.userId) {
            return res.status(400).json({
                success: false,
                message: "You cannot send a message to yourself."
            });
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        const senderAllowed = await isItemParticipant(
            itemId,
            req.user.userId
        );

        const receiverAllowed = await isItemParticipant(
            itemId,
            receiverId
        );

        if (!senderAllowed || !receiverAllowed) {
            return res.status(403).json({
                success: false,
                message: "Only users involved with this item can exchange messages."
            });
        }

        if (claimId) {
            const claim = await Claim.findById(claimId);

            if (
                !claim ||
                claim.item.toString() !== itemId ||
                ![
                    claim.owner.toString(),
                    claim.claimant.toString()
                ].includes(req.user.userId) ||
                ![
                    claim.owner.toString(),
                    claim.claimant.toString()
                ].includes(receiverId)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Invalid claim or message participants."
                });
            }
        }

        const message = await Message.create({
            sender: req.user.userId,
            receiver: receiverId,
            item: itemId,
            claim: claimId || undefined,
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

// Get messages between two users about an item
const getConversation = async (req, res) => {
    try {
        const { itemId, otherUserId } = req.params;
        const currentUserId = req.user.userId;

        const currentUserAllowed = await isItemParticipant(
            itemId,
            currentUserId
        );

        const otherUserAllowed = await isItemParticipant(
            itemId,
            otherUserId
        );

        if (!currentUserAllowed || !otherUserAllowed) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this conversation."
            });
        }

        const messages = await Message.find({
            item: itemId,
            $or: [
                {
                    sender: currentUserId,
                    receiver: otherUserId
                },
                {
                    sender: otherUserId,
                    receiver: currentUserId
                }
            ]
        })
            .populate("sender", "name")
            .populate("receiver", "name")
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            count: messages.length,
            messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve messages."
        });
    }
};

module.exports = {
    sendMessage,
    getConversation
};