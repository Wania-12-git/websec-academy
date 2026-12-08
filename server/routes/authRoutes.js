
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const validateRegistration = require("../middleware/validateRegistration");
const validateLogin = require("../middleware/validateLogin");

const router = express.Router();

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

router.post(
    "/register",
    registrationLimiter,
    validateRegistration,
    register
);

router.post(
    "/login",
    loginLimiter,
    validateLogin,
    login
);

router.post("/logout", logout);

router.get("/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            status: "error",
            message: "You are not logged in"
        });
    }

    res.status(200).json({
        status: "success",
        user: req.session.user
    });
});

module.exports = router;
