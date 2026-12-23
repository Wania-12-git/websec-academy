module.exports = function requireRole(role) {
  return function roleMiddleware(req, res, next) {
    if (!req.session.user) {
      return res.status(401).json({ message: 'Please log in first.' });
    }

    if (req.session.user.role !== role) {
      return res.status(403).json({ message: 'You do not have permission to do that.' });
    }

    next();
  };
};
