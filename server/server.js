
const express = require("express");

const app = express();
const PORT = 3000;
const databaseRoutes = require("./routes/databaseRoutes");
// Database routes
app.use("/api/database", databaseRoutes);
// Middleware
const requestLogger = require("./middleware/requestLogger");
const notFound = require("./middleware/notFound");
app.use(express.json());
app.use(requestLogger);

// Routes
const healthRoutes = require("./routes/healthRoutes");
app.use("/api/health", healthRoutes);



// Handle nonexistent routes
app.use(notFound);

// Handle application errors
const errorHandler = require("./middleware/errorHandler");
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
