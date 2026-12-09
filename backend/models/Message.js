
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        item: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            required: true
        },

        claim: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Claim"
        },

        content: {
            type: String,
            required: true,
            trim: true
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Improve conversation query performance
messageSchema.index({
    item: 1,
    sender: 1,
    receiver: 1,
    createdAt: 1
});

module.exports = mongoose.model("Message", messageSchema);
