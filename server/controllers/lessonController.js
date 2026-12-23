const db = require('../config/database');

async function verifyLessonAccess(req, res, lesson) {
  const user = req.session.user;

  if (user.role === 'admin' && Number(user.id) === 8) return true;

  if (user.role === 'teacher') {
    const owned = await db.query(
      'SELECT id FROM courses WHERE id = $1 AND (teacher_id IS NULL OR teacher_id = $2)',
      [lesson.course_id, user.id]
    );
    if (owned.rowCount) return true;
    res.status(403).json({ message: 'You can only access global courses or courses you own.' });
    return false;
  }

  if (user.role === 'student') {
    const allowed = await db.query(`
      SELECT 1 FROM courses c
      JOIN users u ON u.id = $1 AND u.role = 'student'
      WHERE c.id = $2
        AND (c.teacher_id IS NULL OR c.teacher_id = u.assigned_teacher_id)
    `, [user.id, lesson.course_id]);
    if (allowed.rowCount) return true;
    res.status(403).json({ message: 'This lesson is not available to your student account.' });
    return false;
  }

  res.status(403).json({ message: 'Your account cannot access lessons.' });
  return false;
}

exports.getLesson = async (req, res) => {
  const result = await db.query(`
    SELECT l.id, l.title, l.slug, l.description, l.content, l.course_id,
           c.title AS course_title, c.slug AS course_slug
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE c.slug = $1 AND l.slug = $2
  `, [req.params.courseSlug, req.params.lessonSlug]);
  if (!result.rowCount) return res.status(404).json({ message: 'Lesson not found.' });
  if (!await verifyLessonAccess(req, res, result.rows[0])) return;
  res.json({ lesson: result.rows[0] });
};

exports.getLessonQuestions = async (req, res) => {
  const lessonResult = await db.query(`
    SELECT l.id, l.course_id
    FROM lessons l JOIN courses c ON c.id = l.course_id
    WHERE c.slug = $1 AND l.slug = $2
  `, [req.params.courseSlug, req.params.lessonSlug]);
  if (!lessonResult.rowCount) return res.status(404).json({ message: 'Lesson not found.' });
  if (!await verifyLessonAccess(req, res, lessonResult.rows[0])) return;

  const isStudent = req.session.user.role === 'student';
  const result = await db.query(`
    SELECT q.id, q.question_text, q.max_marks, q.question_type, q.options,
           CASE WHEN $3::boolean THEN a.submitted_answer END AS submitted_answer,
           CASE WHEN $3::boolean THEN a.marks_awarded END AS marks_awarded,
           CASE WHEN $3::boolean THEN a.feedback END AS feedback,
           CASE WHEN $3::boolean THEN a.answer_status END AS answer_status,
           CASE WHEN $3::boolean THEN a.graded_at END AS graded_at,
           CASE WHEN $3::boolean THEN a.submitted_at END AS submitted_at
    FROM questions q
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    LEFT JOIN answers a ON a.question_id = q.id AND a.user_id = $4
    WHERE c.slug = $1 AND l.slug = $2
    ORDER BY q.id
  `, [req.params.courseSlug, req.params.lessonSlug, isStudent, isStudent ? req.session.user.id : null]);
  res.json({ questions: result.rows });
};