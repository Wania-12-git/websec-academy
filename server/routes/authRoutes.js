const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const validateRegistration = require("../middleware/validateRegistration");
const validateLogin = require("../middleware/validateLogin");

const {
    generateToken
} = require("../middleware/csrfProtection");

const router = express.Router();


// Registration rate limit
const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many registration attempts. Try again later."
    }
});


// Login rate limit
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many login attempts. Try again later."
    }
});


// Get a CSRF token
router.get("/csrf-token", (req, res) => {
    res.status(200).json({
        status: "success",
        token: generateToken(req)
    });
});


// Register
router.post(
    "/register",
    registrationLimiter,
    validateRegistration,
    register
);


// Login
router.post(
    "/login",
    loginLimiter,
    validateLogin,
    login
);


// Logout
router.post("/logout", logout);


// Get the current logged-in user
router.get("/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            status: "error",
            message: "Not authenticated"
        });
    }

    res.status(200).json({
        status: "success",
        user: req.session.user
    });
});

module.exports = router;