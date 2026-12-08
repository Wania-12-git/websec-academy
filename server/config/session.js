
const session = require("express-session");
const connectPgSimple = require("connect-pg-simple");

const pool = require("./database");

const PostgreSQLStore = connectPgSimple(session);

const sessionStore = new PostgreSQLStore({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true
});

const sessionMiddleware = session({
    store: sessionStore,
    name: "websec.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 2
    }
});

module.exports = sessionMiddleware;
