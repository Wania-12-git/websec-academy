// Basic CSRF defense for this same-origin browser application.
module.exports = function sameOrigin(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();

  const origin = req.get('origin');
  if (origin && origin !== `${req.protocol}://${req.get('host')}`) {
    return res.status(403).json({ message: 'Cross-origin request blocked.' });
  }
  next();
};
