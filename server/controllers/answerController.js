const db = require('../config/database');

exports.submitAnswer = async (req, res) => {
  const { answer } = req.body || {};
  if (typeof answer !== 'string' || !answer.trim() || answer.trim().length > 5000) {
    return res.status(400).json({ message: 'Write an answer of 1 to 5,000 characters.' });
  }

  const questionResult = await db.query(
    `SELECT q.id, q.max_marks, c.id AS course_id
     FROM questions q
     JOIN lessons l ON l.id = q.lesson_id
     JOIN courses c ON c.id = l.course_id
     WHERE q.id = $1`,
    [req.params.questionId]
  );
  if (!questionResult.rowCount) return res.status(404).json({ message: 'Question not found.' });

  const question = questionResult.rows[0];
  const enrollment = await db.query(
    `SELECT 1 FROM class_enrollments
     WHERE user_id = $1 AND course_id = $2
     UNION
     SELECT 1 FROM users
     WHERE id = $1 AND course_id = $2`,
    [req.session.user.id, question.course_id]
  );
  if (!enrollment.rowCount) {
    return res.status(403).json({ message: 'You are not enrolled in this class.' });
  }

  await db.query(`
    INSERT INTO answers (user_id, question_id, submitted_answer, is_correct, marks_awarded, feedback, graded_by, graded_at, answer_status, submitted_at)
    VALUES ($1, $2, $3, FALSE, NULL, '', NULL, NULL, 'pending', NOW())
    ON CONFLICT (user_id, question_id) DO UPDATE SET
      submitted_answer = EXCLUDED.submitted_answer,
      is_correct = FALSE,
      marks_awarded = NULL,
      feedback = '',
      graded_by = NULL,
      graded_at = NULL,
      answer_status = 'pending',
      submitted_at = NOW()
    RETURNING id, submitted_answer, answer_status, submitted_at
  `, [req.session.user.id, question.id, answer.trim()]);

  const saved = await db.query(
    'SELECT id, submitted_answer, answer_status, submitted_at FROM answers WHERE user_id = $1 AND question_id = $2',
    [req.session.user.id, question.id]
  );

  res.json({
    saved: true,
    message: 'Your answer has been submitted. Your teacher will grade it.',
    submission: saved.rows[0],
    maxMarks: question.max_marks
  });
};
