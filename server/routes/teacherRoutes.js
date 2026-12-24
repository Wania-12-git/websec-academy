
const router = require('express').Router();

const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireTeacherOrAdmin = require('../middleware/requireTeacherOrAdmin');

const teacher = require('../controllers/teacherController');

const teacherPermissions = [
  requireAuth,
  requireTeacherOrAdmin
];

router.get('/catalog', teacherPermissions, asyncHandler(teacher.getCatalog));
router.get('/classes', teacherPermissions, asyncHandler(teacher.getClasses));
router.get('/lessons', teacherPermissions, asyncHandler(teacher.getLessons));

router.post('/courses', teacherPermissions, asyncHandler(teacher.createCourse));
router.post('/lessons', teacherPermissions, asyncHandler(teacher.createLesson));
router.post('/questions', teacherPermissions, asyncHandler(teacher.createQuestion));

router.get('/students', teacherPermissions, asyncHandler(teacher.getStudents));
router.delete('/students/:studentId', teacherPermissions, asyncHandler(teacher.removeStudent));

router.get('/submissions', teacherPermissions, asyncHandler(teacher.getSubmissions));
router.patch('/answers/:answerId/grade', teacherPermissions, asyncHandler(teacher.gradeAnswer));

router.get('/analytics', teacherPermissions, asyncHandler(teacher.getAnalytics));

module.exports = router;
