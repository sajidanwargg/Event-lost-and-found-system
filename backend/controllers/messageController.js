

const Message = require("../models/Message");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

// Send a message
const sendMessage = async (req, res) => {
    try {
        const { itemId, receiverId, claimId, content } = req.body;

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        const message = await Message.create({
            sender: req.user.userId,
            receiver: receiverId,
            item: itemId,
            claim: claimId || undefined,
            content
        });

        res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: message
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get conversation about an item
const getConversation = async (req, res) => {
    try {
        const { itemId, otherUserId } = req.params;
        const currentUserId = req.user.userId;

        const messages = await Message.find({
            item: itemId,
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
            message: error.message
        });
    }
};

module.exports = {
    sendMessage,
    getConversation
};
