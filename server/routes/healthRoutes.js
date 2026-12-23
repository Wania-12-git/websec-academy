const router = require('express').Router();
const asyncHandler = require('../middleware/asyncHandler');
const controller = require('../controllers/healthController');

router.get('/', asyncHandler(controller.getHealth));

module.exports = router;