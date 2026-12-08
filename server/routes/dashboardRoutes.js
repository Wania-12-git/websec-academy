
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");
const authorizeRoles = require("../middleware/authorizeRoles");


// Student dashboard
router.get(
    "/student",
    requireAuth,
    authorizeRoles("student"),
    (req, res) => {
        res.status(200).json({
            status: "success",
            message: "Welcome to the student dashboard!"
        });
    }
);


// Instructor dashboard
router.get(
    "/instructor",
    requireAuth,
    authorizeRoles("instructor", "admin"),
    (req, res) => {
        res.status(200).json({
            status: "success",
            message: "Welcome to the instructor dashboard!"
        });
    }
);


// Administrator dashboard
router.get(
    "/admin",
    requireAuth,
    authorizeRoles("admin"),
    (req, res) => {
        res.status(200).json({
            status: "success",
            message: "Welcome to the administrator dashboard!"
        });
    }
);

module.exports = router;
