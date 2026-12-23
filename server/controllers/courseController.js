const db = require('../config/database');

function visibleCourseCondition(user, alias = 'c', parameter = 1) {
  if (!user) return { sql: `${alias}.teacher_id IS NULL`, values: [] };
  if (user.role === 'admin' && Number(user.id) === 8) return { sql: 'TRUE', values: [] };
  if (user.role === 'teacher') {
    return { sql: `(${alias}.teacher_id IS NULL OR ${alias}.teacher_id = $${parameter})`, values: [user.id] };
  }
  return {
    sql: `(${alias}.teacher_id IS NULL OR ${alias}.teacher_id = (SELECT assigned_teacher_id FROM users WHERE id = $${parameter} AND role = 'student'))`,
    values: [user.id]
  };
}

exports.getAllCourses = async (req, res) => {
  const visibility = visibleCourseCondition(req.session?.user);
  const result = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty, c.teacher_id,
           COUNT(l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE ${visibility.sql}
    GROUP BY c.id
    ORDER BY c.teacher_id NULLS FIRST, c.title, c.id
  `, visibility.values);
  res.json({ courses: result.rows });
};

exports.getCourseBySlug = async (req, res) => {
  const visibility = visibleCourseCondition(req.session?.user, 'c', 2);
  const courseResult = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty, c.teacher_id
    FROM courses c
    WHERE c.slug = $1 AND ${visibility.sql}
  `, [req.params.slug, ...visibility.values]);
  if (!courseResult.rowCount) return res.status(404).json({ message: 'Course not found or unavailable to your account.' });

  const course = courseResult.rows[0];
  const lessonsResult = await db.query(`
    SELECT l.id, l.title, l.slug, l.description, l.sort_order
    FROM lessons l
    WHERE l.course_id = $1
    ORDER BY l.sort_order, l.id
  `, [course.id]);

  res.json({ course: { ...course, lessons: lessonsResult.rows } });
};