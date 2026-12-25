const db = require('../config/database');

exports.submitAnswer = async (req, res) => {
  const { answer } = req.body || {};
  if (typeof answer !== 'string' || !answer.trim() || answer.trim().length > 5000) {
    return res.status(400).json({ message: 'Write an answer of 1 to 5,000 characters.' });
  }

  const questionResult = await db.query(`
    SELECT q.id, q.max_marks, q.question_type, q.correct_answer, q.explanation, q.options,
           c.id AS course_id, c.teacher_id
    FROM questions q
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE q.id = $1
  `, [req.params.questionId]);
  if (!questionResult.rowCount) return res.status(404).json({ message: 'Question not found.' });

  const question = questionResult.rows[0];
  const access = await db.query(`
    SELECT 1
    FROM users u
    WHERE u.id = $1 AND u.role = 'student'
      AND ($2::bigint IS NULL OR u.assigned_teacher_id = $2)
  `, [req.session.user.id, question.teacher_id]);
  if (!access.rowCount) {
    return res.status(403).json({ message: 'This course is not available to your student account.' });
  }

  if (question.question_type === 'multiple_choice' &&
      !(question.options || []).some(option => String(option) === answer.trim())) {
    return res.status(400).json({ message: 'Choose one of the listed answer options.' });
  }
  if (question.question_type === 'true_false' && !['True', 'False'].includes(answer.trim())) {
    return res.status(400).json({ message: 'Choose True or False.' });
  }

  const objective = ['multiple_choice', 'true_false'].includes(question.question_type);
  const isCorrect = objective &&
    String(answer.trim()).toLocaleLowerCase() === String(question.correct_answer || '').trim().toLocaleLowerCase();
  const status = objective ? (isCorrect ? 'correct' : 'incorrect') : 'pending';
  const marksAwarded = objective ? (isCorrect ? Number(question.max_marks) : 0) : null;
  const feedback = objective ? String(question.explanation || '') : '';

  const saved = await db.query(`
    INSERT INTO answers
      (user_id, question_id, submitted_answer, is_correct, marks_awarded, feedback,
       graded_by, graded_at, answer_status, submitted_at)
    VALUES ($1, $2, $3, $4, $5, $6, NULL,
            CASE WHEN $7::boolean THEN NOW() ELSE NULL END, $8, NOW())
    ON CONFLICT (user_id, question_id) DO UPDATE SET
      submitted_answer = EXCLUDED.submitted_answer,
      is_correct = EXCLUDED.is_correct,
      marks_awarded = EXCLUDED.marks_awarded,
      feedback = EXCLUDED.feedback,
      graded_by = NULL,
      graded_at = EXCLUDED.graded_at,
      answer_status = EXCLUDED.answer_status,
      submitted_at = NOW()
    RETURNING id, submitted_answer, answer_status, marks_awarded, feedback, submitted_at, graded_at
  `, [req.session.user.id, question.id, answer.trim(), objective && isCorrect,
      marksAwarded, feedback, objective, status]);

  res.json({
    saved: true,
    message: objective
      ? 'Your quiz answer has been checked.'
      : 'Your answer has been submitted. Your teacher will grade it.',
    submission: saved.rows[0],
    maxMarks: question.max_marks
  });
};