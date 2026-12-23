const db = require('../config/database');

exports.getClass = async (req, res) => {
  const studentId = req.session.user.id;
  const result = await db.query(`
    SELECT u.assigned_teacher_id,
           t.name AS teacher_name,
           t.email AS teacher_email
    FROM users u
    LEFT JOIN users t ON t.id = u.assigned_teacher_id AND t.role = 'teacher'
    WHERE u.id = $1 AND u.role = 'student'
  `, [studentId]);

  if (!result.rowCount) return res.status(404).json({ message: 'Student account not found.' });
  const assignment = result.rows[0];

  const courses = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty, c.teacher_id,
           COUNT(l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE c.teacher_id IS NULL OR c.teacher_id = $1
    GROUP BY c.id
    ORDER BY c.teacher_id NULLS FIRST, c.title
  `, [assignment.assigned_teacher_id]);

  res.json({
    teacher: assignment.assigned_teacher_id
      ? { id: assignment.assigned_teacher_id, name: assignment.teacher_name, email: assignment.teacher_email }
      : null,
    courses: courses.rows
  });
};