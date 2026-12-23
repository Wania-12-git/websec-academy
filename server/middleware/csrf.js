const crypto = require('crypto');

exports.issueToken = (req, res) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('base64url');
  }

  req.session.save((error) => {
    if (error) return res.status(500).json({ message: 'Could not initialize the security token.' });
    res.json({ csrfToken: req.session.csrfToken });
  });
};

exports.requireToken = (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();

  const supplied = req.get('x-csrf-token');
  if (
    typeof supplied !== 'string' ||
    !req.session.csrfToken ||
    supplied.length !== req.session.csrfToken.length ||
    !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(req.session.csrfToken))
  ) {
    return res.status(403).json({ message: 'Invalid or missing security token.' });
  }
  next();
};
