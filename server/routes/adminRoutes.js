
const router = require('express').Router();

const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireSoleAdmin = require('../middleware/requireSoleAdmin');

const admin = require('../controllers/adminController');
const contact = require('../controllers/contactController');

const adminOnly = [requireAuth, requireSoleAdmin];

// Contact inbox
router.get(
  '/contact-messages',
  ...adminOnly,
  asyncHandler(contact.getMessages)
);

router.patch(
  '/contact-messages/:messageId/status',
  ...adminOnly,
  asyncHandler(contact.updateStatus)
);

// Global courses
router.get('/courses', ...adminOnly, asyncHandler(admin.getGlobalCourses));
router.post('/courses', ...adminOnly, asyncHandler(admin.createGlobalCourse));

// Global lessons
router.get('/lessons', ...adminOnly, asyncHandler(admin.getGlobalLessons));
router.post('/lessons', ...adminOnly, asyncHandler(admin.createGlobalLesson));

// Global questions
router.get('/questions', ...adminOnly, asyncHandler(admin.getGlobalQuestions));
router.post('/questions', ...adminOnly, asyncHandler(admin.createGlobalQuestion));

// User and teacher management
router.get('/users', ...adminOnly, asyncHandler(admin.getUsers));
router.get('/teachers', ...adminOnly, asyncHandler(admin.getTeachers));

router.patch(
  '/users/:userId/teacher',
  ...adminOnly,
  asyncHandler(admin.assignTeacher)
);

module.exports = router;
