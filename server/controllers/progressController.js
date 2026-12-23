const db = require('../config/database');

exports.getProgress = async (req, res) => {
  const result = await db.query(`
    SELECT COUNT(*)::int AS attempted,
           COUNT(*) FILTER (WHERE answer_status = 'correct')::int AS correct,
           COUNT(*) FILTER (WHERE answer_status = 'partial')::int AS partial,
           COUNT(*) FILTER (WHERE answer_status = 'incorrect')::int AS incorrect,
           COUNT(*) FILTER (WHERE answer_status = 'pending')::int AS pending,
           COALESCE(SUM(marks_awarded), 0)::numeric AS marks_awarded
    FROM answers
    WHERE user_id = $1
  `, [req.session.user.id]);

  const feedback = await db.query(`
    SELECT a.id, a.submitted_answer, a.marks_awarded, a.feedback,
           a.answer_status, a.graded_at, a.submitted_at,
           q.question_text, q.max_marks, l.title AS lesson_title,
           c.title AS course_title
    FROM answers a
    JOIN questions q ON q.id = a.question_id
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE a.user_id = $1
    ORDER BY a.submitted_at DESC, a.id DESC
  `, [req.session.user.id]);

  res.json({ progress: result.rows[0], submissions: feedback.rows });
};