require("dotenv").config();

if (!process.env.DATABASE_URL || !process.env.SESSION_SECRET) {
    throw new Error("Required environment variables are missing");
}
const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

const requestLogger = require("./middleware/requestLogger");
const sessionMiddleware = require("./config/session");



// Middleware
app.use(express.json());
app.use(requestLogger);
app.use(sessionMiddleware);


app.use(requestLogger);

// Routes
const healthRoutes = require("./routes/healthRoutes");
const databaseRoutes = require("./routes/databaseRoutes");
const authRoutes = require("./routes/authRoutes");

app.use("/api/health", healthRoutes);
app.use("/api/database", databaseRoutes);
app.use("/api/auth", authRoutes);

// Error handling
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
