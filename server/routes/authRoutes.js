
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const { register } = require("../controllers/authController");
const validateRegistration = require("../middleware/validateRegistration");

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

router.post(
    "/register",
    registrationLimiter,
    validateRegistration,
    register
);

module.exports = router;
