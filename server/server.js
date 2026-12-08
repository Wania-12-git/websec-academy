
require("dotenv").config();

if (!process.env.DATABASE_URL || !process.env.SESSION_SECRET) {
    throw new Error("Required environment variables are missing");
}

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;


// Middleware
const requestLogger = require("./middleware/requestLogger");
const sessionMiddleware = require("./config/session");

const {
    csrfSynchronisedProtection
} = require("./middleware/csrfProtection");


// Routes
const healthRoutes = require("./routes/healthRoutes");
const databaseRoutes = require("./routes/databaseRoutes");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");


// Error handling
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");


// General middleware
app.use(express.json());
app.use(requestLogger);
app.use(sessionMiddleware);


// Serve the frontend from the public folder.
app.use(express.static(path.join(__dirname, "../public")));


// CSRF protection
app.use(csrfSynchronisedProtection);


// API routes
app.use("/api/health", healthRoutes);
app.use("/api/database", databaseRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);


// Handle unknown routes
app.use(notFound);


// Handle application errors
app.use(errorHandler);


// Start server
app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
