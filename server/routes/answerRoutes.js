const router = require('express').Router();
const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const answers = require('../controllers/answerController');
router.post('/:questionId/answer', requireAuth, requireRole('student'), asyncHandler(answers.submitAnswer));
module.exports = router;
