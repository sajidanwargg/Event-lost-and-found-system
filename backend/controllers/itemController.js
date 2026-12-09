const Item = require("../models/Item");

// Get all items
const getAllItems = async (req, res) => {
    try {
        const { type, category, search, status } = req.query;

        const filter = {};

        if (type) filter.type = type;
        if (category) filter.category = category;
        if (status) filter.status = status;

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } }
            ];
        }

        const items = await Item.find(filter)
            .populate("reporter", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve items."
        });
    }
};

// Get a single item
const getItemById = async (req, res) => {
    try {
        const item = await Item.findById(req.params.id)
            .populate("reporter", "name email");

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        res.status(200).json({
            success: true,
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve item."
        });
    }
};

// Create a new lost or found item
const createItem = async (req, res) => {
    try {
        const { title, description, category, type, location, date, image } = req.body;

        if (!title || !description || !category || !type || !location || !date) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required item details."
            });
        }

        if (!["lost", "found"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Item type must be lost or found."
            });
        }

        const item = await Item.create({
            title,
            description,
            category,
            type,
            location,
            date,
            image,
            reporter: req.user.userId
        });

        res.status(201).json({
            success: true,
            message: "Item reported successfully.",
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create item."
        });
    }
};

// Update an item
const updateItem = async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        if (item.reporter.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to update this item."
            });
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "type",
            "location",
            "date",
            "image"
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                item[field] = req.body[field];
            }
        });

        await item.save();

        res.status(200).json({
            success: true,
            message: "Item updated successfully.",
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update item."
        });
    }
};

// Delete an item
const deleteItem = async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        if (item.reporter.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to delete this item."
            });
        }

        await item.deleteOne();

        res.status(200).json({
            success: true,
            message: "Item deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete item."
        });
    }
};

module.exports = {
    getAllItems,
    getItemById,
    createItem,
    updateItem,
    deleteItem
};