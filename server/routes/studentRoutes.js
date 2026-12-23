
const router = require('express').Router();

const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const student = require('../controllers/studentController');

router.get(
  '/class',
  requireAuth,
  requireRole('student'),
  asyncHandler(student.getClass)
);

module.exports = router;
