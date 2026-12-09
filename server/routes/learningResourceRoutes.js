
const express = require("express");

const {
    getLearningResources,
    getLearningTopics
} = require("../controllers/learningResourceController");

const requireAuth = require("../middleware/requireAuth");
const validateResourceQuery = require("../middleware/validateResourceQuery");

const router = express.Router();

// All learning library endpoints require authentication.
router.use(requireAuth);

router.get("/topics", getLearningTopics);

router.get(
    "/resources",
    validateResourceQuery,
    getLearningResources
);

module.exports = router;
