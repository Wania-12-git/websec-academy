
const express = require("express");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Routes
const healthRoutes = require("./routes/healthRoutes");

app.use("/api/health", healthRoutes);

// Start server
app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
