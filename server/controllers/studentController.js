const db = require('../config/database');

exports.joinClass = async (req, res) => {
  const classCode = String(req.body.classCode || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6,20}$/.test(classCode)) {
    return res.status(400).json({ message: 'Enter a valid class code.' });
  }

  const course = await db.query(
    `SELECT id, title, slug, description
     FROM courses
     WHERE class_code = $1 AND teacher_id IS NOT NULL`,
    [classCode]
  );

  if (!course.rowCount) {
    return res.status(404).json({ message: 'That class code was not found.' });
  }

  await db.query(
    `UPDATE users SET course_id = $1
     WHERE id = $2 AND role = 'student'`,
    [course.rows[0].id, req.session.user.id]
  );
  await db.query(
    `INSERT INTO class_enrollments(user_id, course_id)
     VALUES ($1, $2)
     ON CONFLICT(user_id, course_id) DO NOTHING`,
    [req.session.user.id, course.rows[0].id]
  );

  req.session.user.course_id = course.rows[0].id;

  res.json({
    message: 'You joined the class successfully.',
    course: course.rows[0]
  });
};

exports.getClass = async (req, res) => {
  const result = await db.query(
    `SELECT c.id, c.title, c.slug, c.description, ce.enrolled_at
     FROM class_enrollments ce
     JOIN courses c ON c.id = ce.course_id
     WHERE ce.user_id = $1
     ORDER BY ce.enrolled_at DESC, c.title`,
    [req.session.user.id]
  );
  res.json({
    course: result.rows[0] || null,
    courses: result.rows
  });
};

exports.leaveClass = async (req, res) => {
  const courseId = String(req.params.courseId);
  if (!/^[1-9]\d*$/.test(courseId)) {
    return res.status(400).json({ message: 'Invalid class.' });
  }

  const removed = await db.query(
    'DELETE FROM class_enrollments WHERE user_id = $1 AND course_id = $2 RETURNING course_id',
    [req.session.user.id, courseId]
  );
  if (!removed.rowCount) {
    return res.status(404).json({ message: 'You are not enrolled in that class.' });
  }

  await db.query(
    `UPDATE users
     SET course_id = (
       SELECT course_id FROM class_enrollments
       WHERE user_id = $1
       ORDER BY enrolled_at DESC
       LIMIT 1
     )
     WHERE id = $1`,
    [req.session.user.id]
  );

  const fallback = await db.query(
    'SELECT course_id FROM users WHERE id = $1',
    [req.session.user.id]
  );
  req.session.user.course_id = fallback.rows[0].course_id;

  res.json({ message: 'You left the class.' });
};
