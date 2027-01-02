
const db = require('../config/database');

exports.getClass = async (req, res) => {
  const studentResult = await db.query(`
    SELECT
      s.id,
      s.course_id,
      s.assigned_teacher_id,
      t.name AS teacher_name,
      t.email AS teacher_email
    FROM users s
    LEFT JOIN users t ON t.id = s.assigned_teacher_id
      AND t.role = 'teacher'
    WHERE s.id = $1 AND s.role = 'student'
  `, [req.session.user.id]);

  if (!studentResult.rowCount) {
    return res.status(404).json({
      message: 'Student account not found.'
    });
  }

  const student = studentResult.rows[0];

  if (!student.assigned_teacher_id) {
    return res.json({
      teacher: null,
      course: null,
      courses: []
    });
  }

  const coursesResult = await db.query(`
    SELECT
      id,
      title,
      slug,
      description,
      difficulty
    FROM courses
    WHERE teacher_id = $1
    ORDER BY title ASC, id ASC
  `, [student.assigned_teacher_id]);

  const courses = coursesResult.rows;

  const selectedCourse =
    courses.find(course => String(course.id) === String(student.course_id)) ||
    courses[0] ||
    null;

  return res.json({
    teacher: {
      id: student.assigned_teacher_id,
      name: student.teacher_name,
      email: student.teacher_email
    },
    course: selectedCourse,
    courses
  });
};
