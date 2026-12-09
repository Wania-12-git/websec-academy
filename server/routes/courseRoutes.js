
const express = require("express");
const router = express.Router();

const controller = require("../controllers/courseController");

router.get("/", controller.getCourses);
router.get("/progress/me", controller.getMyProgress);
router.get("/:courseSlug/lessons/:lessonSlug", controller.getLesson);
router.get("/:slug", controller.getCourse);
router.post("/progress/:lessonId/complete", controller.completeLesson);

module.exports = router;
