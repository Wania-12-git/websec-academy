
const router = require('express').Router();

const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const teacher = require('../controllers/teacherController');

const teacherOnly = [
  requireAuth,
  requireRole('teacher')
];

// Course and lesson management
router.get(
  '/catalog',
  teacherOnly,
  asyncHandler(teacher.getCatalog)
);

router.get(
  '/classes',
  teacherOnly,
  asyncHandler(teacher.getClasses)
);

router.get(
  '/lessons',
  teacherOnly,
  asyncHandler(teacher.getLessons)
);

router.post(
  '/courses',
  teacherOnly,
  asyncHandler(teacher.createCourse)
);

router.post(
  '/lessons',
  teacherOnly,
  asyncHandler(teacher.createLesson)
);

// Question management
router.post(
  '/questions',
  teacherOnly,
  asyncHandler(teacher.createQuestion)
);

// Assigned students
router.get(
  '/classes/:courseId/students',
  teacherOnly,
  asyncHandler(teacher.getStudents)
);

router.delete(
  '/classes/:courseId/students/:studentId',
  teacherOnly,
  asyncHandler(teacher.removeStudent)
);

// Student submissions and grading
router.get(
  '/submissions',
  teacherOnly,
  asyncHandler(teacher.getSubmissions)
);

router.patch(
  '/answers/:answerId/grade',
  teacherOnly,
  asyncHandler(teacher.gradeAnswer)
);

// Teacher analytics
router.get(
  '/analytics',
  teacherOnly,
  asyncHandler(teacher.getAnalytics)
);

module.exports = router;
