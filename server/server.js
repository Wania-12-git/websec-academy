
const express = require("express");

const app = express();
const PORT = 3000;

// Middleware
const requestLogger = require("./middleware/requestLogger");

app.use(express.json());
app.use(requestLogger);

// Routes
const healthRoutes = require("./routes/healthRoutes");

app.use("/api/health", healthRoutes);
const errorHandler = require("./middleware/errorHandler");
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
