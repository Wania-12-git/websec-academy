const router = require('express').Router();
const asyncHandler = require('../middleware/asyncHandler');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const progress = require('../controllers/progressController');
router.get('/', requireAuth, requireRole('student'), asyncHandler(progress.getProgress));
module.exports = router;
