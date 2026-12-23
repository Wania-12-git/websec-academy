const router = require('express').Router();
const asyncHandler = require('../middleware/asyncHandler');
const courses = require('../controllers/courseController');
const lessons = require('../controllers/lessonController');
const requireAuth = require('../middleware/requireAuth');

router.get('/', asyncHandler(courses.getAllCourses));
router.get('/:courseSlug/lessons/:lessonSlug/questions', requireAuth, asyncHandler(lessons.getLessonQuestions));
router.get('/:courseSlug/lessons/:lessonSlug', requireAuth, asyncHandler(lessons.getLesson));
router.get('/:slug', asyncHandler(courses.getCourseBySlug));
module.exports = router;
