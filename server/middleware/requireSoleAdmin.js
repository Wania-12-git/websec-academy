// Account ID 8 is the single designated administrator account for this installation.
module.exports = function requireSoleAdmin(req, res, next) {
  const user = req.session?.user;
  if (!user) {
    return res.status(401).json({ message: 'Please log in first.' });
  }
  if (Number(user.id) !== 8 || user.role !== 'admin') {
    return res.status(403).json({
      message: 'Only the designated administrator can access this area.'
    });
  }
  return next();
};
