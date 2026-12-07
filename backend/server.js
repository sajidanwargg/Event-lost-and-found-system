// Import Express
const express = require("express");

// Import CORS
const cors = require("cors");

// Load environment variables
require("dotenv").config();

// Create Express application
const app = express();

// Define server port
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
    res.send("Campus Lost & Found Backend is Running!");
});

// Test API route
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Campus Lost & Found API is working!"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});