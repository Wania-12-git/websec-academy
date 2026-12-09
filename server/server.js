
require("dotenv").config();

if (!process.env.DATABASE_URL || !process.env.SESSION_SECRET) {
    throw new Error("Required environment variables are missing");
}

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const requestLogger = require("./middleware/requestLogger");
const sessionMiddleware = require("./config/session");

const {
    csrfSynchronisedProtection
} = require("./middleware/csrfProtection");

const healthRoutes = require("./routes/healthRoutes");
const databaseRoutes = require("./routes/databaseRoutes");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const learningResourceRoutes =
    require("./routes/learningResourceRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const courseRoutes = require("./routes/courseRoutes");

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

app.use(express.json({ limit: "30kb" }));
app.use(requestLogger);
app.use(sessionMiddleware);

app.use(express.static(path.join(__dirname, "../public")));

app.use(csrfSynchronisedProtection);

app.use("/api/health", healthRoutes);
app.use("/api/database", databaseRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/learning", learningResourceRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/courses", courseRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`WebSec Academy running on port ${PORT}`);
});
