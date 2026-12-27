
const db = require('../config/database');

exports.submitAnswer = async (req, res) => {
  const { answer } = req.body || {};

  if (
    typeof answer !== 'string' ||
    !answer.trim() ||
    answer.trim().length > 5000
  ) {
    return res.status(400).json({
      message: 'Write an answer of 1 to 5,000 characters.'
    });
  }

  const studentId = req.session.user.id;
  const questionId = req.params.questionId;
  const submittedAnswer = answer.trim();

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // Prevent simultaneous submissions for the same question and student.
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`${studentId}:${questionId}`]
    );

    const questionResult = await client.query(`
      SELECT
        q.id,
        q.max_marks,
        q.question_type,
        q.options,
        c.teacher_id
      FROM questions q
      JOIN lessons l ON l.id = q.lesson_id
      JOIN courses c ON c.id = l.course_id
      WHERE q.id = $1
    `, [questionId]);

    if (!questionResult.rowCount) {
      await client.query('ROLLBACK');

      return res.status(404).json({
        message: 'Question not found.'
      });
    }

    const question = questionResult.rows[0];

    // Students must have an assigned teacher.
    // For teacher-owned courses, the assigned teacher must own the course.
    // Global courses are available to students with an assigned teacher.
    const access = await client.query(`
      SELECT 1
      FROM users
      WHERE id = $1
        AND role = 'student'
        AND assigned_teacher_id IS NOT NULL
        AND (
          $2::bigint IS NULL
          OR assigned_teacher_id = $2
        )
    `, [studentId, question.teacher_id]);

    if (!access.rowCount) {
      await client.query('ROLLBACK');

      return res.status(403).json({
        message: 'This course is not available to your student account.'
      });
    }

    const options = Array.isArray(question.options)
      ? question.options
      : [];

    if (
      question.question_type === 'multiple_choice' &&
      !options.some(option => String(option) === submittedAnswer)
    ) {
      await client.query('ROLLBACK');

      return res.status(400).json({
        message: 'Choose one of the listed answer options.'
      });
    }

    if (
      question.question_type === 'true_false' &&
      !['True', 'False'].includes(submittedAnswer)
    ) {
      await client.query('ROLLBACK');

      return res.status(400).json({
        message: 'Choose True or False.'
      });
    }

    // All answers are manually graded by the assigned teacher.
    const isCorrect = false;
    const marksAwarded = 0;
    const feedback = '';
    const status = 'pending';

    // Update an existing submission rather than creating duplicates.
    const existing = await client.query(`
      SELECT id
      FROM answers
      WHERE user_id = $1
        AND question_id = $2
      ORDER BY submitted_at DESC, id DESC
      LIMIT 1
    `, [studentId, question.id]);

    let saved;

    if (existing.rowCount) {
      saved = await client.query(`
        UPDATE answers
        SET submitted_answer = $1,
            is_correct = $2,
            marks_awarded = $3,
            feedback = $4,
            graded_by = NULL,
            graded_at = NULL,
            answer_status = $5,
            submitted_at = NOW()
        WHERE id = $6
        RETURNING
          id,
          submitted_answer,
          answer_status,
          marks_awarded,
          feedback,
          submitted_at,
          graded_at
      `, [
        submittedAnswer,
        isCorrect,
        marksAwarded,
        feedback,
        status,
        existing.rows[0].id
      ]);
    } else {
      saved = await client.query(`
        INSERT INTO answers (
          user_id,
          question_id,
          submitted_answer,
          is_correct,
          marks_awarded,
          feedback,
          graded_by,
          graded_at,
          answer_status,
          submitted_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          NULL, NULL, $7, NOW()
        )
        RETURNING
          id,
          submitted_answer,
          answer_status,
          marks_awarded,
          feedback,
          submitted_at,
          graded_at
      `, [
        studentId,
        question.id,
        submittedAnswer,
        isCorrect,
        marksAwarded,
        feedback,
        status
      ]);
    }

    await client.query('COMMIT');

    return res.json({
      saved: true,
      message: 'Your answer has been submitted. Your assigned teacher will grade it.',
      submission: saved.rows[0],
      maxMarks: question.max_marks
    });

  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};
