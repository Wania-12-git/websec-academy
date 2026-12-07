
const express = require("express");

const app = express();

const PORT = 3000;

// Middleware
app.use(express.json());

// First API endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "WebSec Academy API is running! Version 2",
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
