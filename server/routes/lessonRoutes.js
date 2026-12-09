
const express = require("express");

const {
    getPublishedLessons,
    getManagedLessons,
    getLessonById,
    createLesson,
    updateLesson,
    publishLesson,
    unpublishLesson
} = require("../controllers/lessonController");

const requireAuth = require("../middleware/requireAuth");
const authorizeRoles = require("../middleware/authorizeRoles");
const validateLesson = require("../middleware/validateLesson");

const router = express.Router();

router.use(requireAuth);

// Students and other authenticated users can browse published lessons.
router.get("/", getPublishedLessons);

// Only instructors and administrators can manage lessons.
router.get(
    "/manage",
    authorizeRoles("instructor", "admin"),
    getManagedLessons
);

router.post(
    "/",
    authorizeRoles("instructor", "admin"),
    validateLesson,
    createLesson
);

router.get("/:id", getLessonById);

router.put(
    "/:id",
    authorizeRoles("instructor", "admin"),
    validateLesson,
    updateLesson
);

router.patch(
    "/:id/publish",
    authorizeRoles("instructor", "admin"),
    publishLesson
);

router.patch(
    "/:id/unpublish",
    authorizeRoles("instructor", "admin"),
    unpublishLesson
);

module.exports = router;
