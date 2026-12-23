const router = require('express').Router();
const asyncHandler = require('../middleware/asyncHandler');
const rateLimit = require('../middleware/authRateLimit');
const validateRegistration = require('../middleware/validateRegistration');
const validateLogin = require('../middleware/validateLogin');
const auth = require('../controllers/authController');
const csrf = require('../middleware/csrf');

router.get('/csrf', csrf.issueToken);
router.post('/register', rateLimit, validateRegistration, asyncHandler(auth.register));
router.post('/login', rateLimit, validateLogin, asyncHandler(auth.login));
router.get('/me', auth.getCurrentUser);
router.post('/logout', auth.logout);
module.exports = router;
