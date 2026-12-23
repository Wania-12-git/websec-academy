const router = require('express').Router();
const rateLimit = require('express-rate-limit');

const asyncHandler = require('../middleware/asyncHandler');
const contact = require('../controllers/contactController');

const contactLimit = rateLimit({
  windowMs: 2 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many messages were submitted. Please wait 2 minutes and try again.'
  }
});

router.post(
  '/',
  contactLimit,
  asyncHandler(contact.submit)
);

module.exports = router;