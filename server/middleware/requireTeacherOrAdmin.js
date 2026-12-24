
module.exports = function requireTeacherOrAdmin(req, res, next) {
  const role = req.session?.user?.role;

  if (!['teacher', 'admin'].includes(role)) {
    return res.status(403).json({
      message: 'Teacher or administrator access required.'
    });
  }

  next();
};
