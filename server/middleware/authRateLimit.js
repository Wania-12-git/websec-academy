
const rateLimit = require('express-rate-limit');

module.exports = rateLimit({
  windowMs: 2 * 60 * 1000,
  limit: 14,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many attempts. Please wait up to 2 minutes and try again.'
  }
});
