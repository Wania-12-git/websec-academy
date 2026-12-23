
const db = require('../config/database');

const validText = (value, max) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;

const validId = value => /^[1-9]\d*$/.test(String(value ?? ''));

const validSlug = value =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());

exports.getCatalog = async (req, res) => {
  const result = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty,
           COUNT(l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE c.teacher_id IS NULL OR c.teacher_id = $1
    GROUP BY c.id
    ORDER BY c.teacher_id NULLS FIRST, c.title
  `, [req.session.user.id]);

  res.json({ courses: result.rows });
};

exports.getClasses = async (req, res) => {
  const result = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty,
           COUNT(DISTINCT u.id)::int AS student_count,
           COUNT(DISTINCT l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN users u
      ON u.assigned_teacher_id = c.teacher_id
      AND u.role = 'student'
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE c.teacher_id = $1
    GROUP BY c.id
    ORDER BY c.title
  `, [req.session.user.id]);

  res.json({ classes: result.rows });
};

exports.getStudents = async (req, res) => {
  const ownership = await db.query(
    'SELECT id FROM courses WHERE id = $1 AND teacher_id = $2',
    [req.params.courseId, req.session.user.id]
  );

  if (!ownership.rowCount) {
    return res.status(404).json({
      message: 'Course not found in your workspace.'
    });
  }

  const result = await db.query(`
    SELECT id, name, email, created_at
    FROM users
    WHERE assigned_teacher_id = $1
      AND role = 'student'
    ORDER BY name, id
  `, [req.session.user.id]);

  res.json({ students: result.rows });
};

exports.createLesson = async (req, res) => {
  const { courseId, title, slug, description, content } = req.body || {};

  if (
    !validId(courseId) ||
    !validText(title, 160) ||
    !validSlug(slug) ||
    !validText(description, 1000) ||
    !validText(content, 30000)
  ) {
    return res.status(400).json({
      message: 'Complete all lesson fields. Use a lowercase URL slug with hyphens.'
    });
  }

  const ownership = await db.query(
    'SELECT id FROM courses WHERE id = $1 AND teacher_id = $2',
    [courseId, req.session.user.id]
  );

  if (!ownership.rowCount) {
    return res.status(403).json({
      message: 'You do not own this course.'
    });
  }

  try {
    const result = await db.query(`
      INSERT INTO lessons
        (course_id, title, slug, description, content, sort_order)
      VALUES (
        $1, $2, $3, $4, $5,
        COALESCE(
          (SELECT MAX(sort_order) + 1 FROM lessons WHERE course_id = $1),
          1
        )
      )
      RETURNING id, course_id, title, slug, description, sort_order
    `, [
      courseId,
      title.trim(),
      slug.trim().toLowerCase(),
      description.trim(),
      content.trim()
    ]);

    res.status(201).json({ lesson: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A lesson with that slug already exists in this course.'
      });
    }

    throw error;
  }
};

exports.createQuestion = async (req, res) => {
  const {
    lessonId,
    questionText,
    expectedAnswer,
    maxMarks,
    questionType,
    options,
    correctAnswer,
    explanation
  } = req.body || {};

  const marks = Number(maxMarks);
  const type = typeof questionType === 'string'
    ? questionType
    : 'short_answer';

  let safeOptions = [];

  if (type === 'multiple_choice') {
    safeOptions = Array.isArray(options)
      ? options.map(option =>
          typeof option === 'string' ? option.trim() : option
        )
      : [];

    if (
      safeOptions.length < 2 ||
      safeOptions.length > 8 ||
      !safeOptions.every(
        option =>
          typeof option === 'string' &&
          option.length > 0 &&
          option.length <= 300
      ) ||
      new Set(safeOptions).size !== safeOptions.length ||
      typeof correctAnswer !== 'string' ||
      !safeOptions.some(option => option === correctAnswer.trim())
    ) {
      return res.status(400).json({
        message: 'Multiple-choice questions need 2–8 options and one correct option.'
      });
    }
  } else if (type === 'true_false') {
    safeOptions = ['True', 'False'];

    if (!['True', 'False'].includes(correctAnswer)) {
      return res.status(400).json({
        message: 'Choose True or False as the correct answer.'
      });
    }
  } else if (!['short_answer', 'code_response'].includes(type)) {
    return res.status(400).json({
      message: 'Choose a supported question type.'
    });
  }

  if (
    !validId(lessonId) ||
    !validText(questionText, 2000) ||
    !Number.isInteger(marks) ||
    marks < 1 ||
    marks > 100 ||
    (expectedAnswer != null &&
      (typeof expectedAnswer !== 'string' || expectedAnswer.length > 5000)) ||
    (explanation != null &&
      (typeof explanation !== 'string' || explanation.length > 5000))
  ) {
    return res.status(400).json({
      message: 'Enter valid question details.'
    });
  }

  const ownership = await db.query(`
    SELECT l.id
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE l.id = $1
      AND c.teacher_id = $2
  `, [lessonId, req.session.user.id]);

  if (!ownership.rowCount) {
    return res.status(403).json({
      message: 'You cannot add a question to that lesson.'
    });
  }

  const result = await db.query(`
    INSERT INTO questions (
      lesson_id,
      question_text,
      options,
      correct_answer,
      explanation,
      expected_answer,
      max_marks,
      question_type,
      settings
    )
    VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7, $8, '{}'::jsonb)
    RETURNING
      id, lesson_id, question_text, question_type, options, max_marks
  `, [
    lessonId,
    questionText.trim(),
    JSON.stringify(safeOptions),
    type === 'short_answer' || type === 'code_response'
      ? null
      : correctAnswer,
    String(explanation ?? ''),
    String(expectedAnswer ?? ''),
    marks,
    type
  ]);

  res.status(201).json({ question: result.rows[0] });
};

exports.getSubmissions = async (req, res) => {
  const courseId = req.query.courseId
    ? String(req.query.courseId)
    : null;

  if (courseId && !validId(courseId)) {
    return res.status(400).json({
      message: 'Invalid course filter.'
    });
  }

  const result = await db.query(`
    SELECT
      a.id AS answer_id,
      a.submitted_answer,
      a.marks_awarded,
      a.feedback,
      a.answer_status,
      a.submitted_at,
      a.graded_at,
      u.id AS student_id,
      u.name AS student_name,
      u.email AS student_email,
      q.id AS question_id,
      q.question_text,
      q.expected_answer,
      q.max_marks,
      l.id AS lesson_id,
      l.title AS lesson_title,
      c.id AS course_id,
      c.title AS course_title
    FROM answers a
    JOIN users u
      ON u.id = a.user_id
      AND u.role = 'student'
    JOIN questions q ON q.id = a.question_id
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id = $1
      AND u.assigned_teacher_id = $1
      AND ($2::bigint IS NULL OR c.id = $2)
    ORDER BY a.submitted_at DESC, u.name
  `, [req.session.user.id, courseId]);

  res.json({ submissions: result.rows });
};

exports.gradeAnswer = async (req, res) => {
  const marks = Number(req.body?.marks);
  const feedback = req.body?.feedback;

  if (
    !Number.isFinite(marks) ||
    marks < 0 ||
    typeof feedback !== 'string' ||
    feedback.length > 3000
  ) {
    return res.status(400).json({
      message: 'Enter valid marks and feedback.'
    });
  }

  const answer = await db.query(`
    SELECT a.id, q.max_marks
    FROM answers a
    JOIN users u
      ON u.id = a.user_id
      AND u.role = 'student'
    JOIN questions q ON q.id = a.question_id
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE a.id = $1
      AND c.teacher_id = $2
      AND u.assigned_teacher_id = $2
  `, [req.params.answerId, req.session.user.id]);

  if (!answer.rowCount) {
    return res.status(404).json({
      message: 'Submission not found in your assigned students’ work.'
    });
  }

  const maxMarks = Number(answer.rows[0].max_marks);

  if (marks > maxMarks) {
    return res.status(400).json({
      message: `The maximum mark for this question is ${maxMarks}.`
    });
  }

  const status = marks === 0
    ? 'incorrect'
    : marks === maxMarks
      ? 'correct'
      : 'partial';

  const saved = await db.query(`
    UPDATE answers
    SET
      marks_awarded = $1,
      feedback = $2,
      graded_by = $3,
      graded_at = NOW(),
      answer_status = $4,
      is_correct = $5
    WHERE id = $6
    RETURNING id, marks_awarded, feedback, answer_status, graded_at
  `, [
    marks,
    feedback.trim(),
    req.session.user.id,
    status,
    status === 'correct',
    req.params.answerId
  ]);

  res.json({
    message: 'Grade and feedback saved.',
    answer: saved.rows[0]
  });
};

exports.removeStudent = async (req, res) => {
  const ownership = await db.query(
    'SELECT id FROM courses WHERE id = $1 AND teacher_id = $2',
    [req.params.courseId, req.session.user.id]
  );

  if (!ownership.rowCount) {
    return res.status(404).json({
      message: 'Course not found in your workspace.'
    });
  }

  const removed = await db.query(`
    UPDATE users
    SET assigned_teacher_id = NULL
    WHERE id = $1
      AND role = 'student'
      AND assigned_teacher_id = $2
    RETURNING id
  `, [req.params.studentId, req.session.user.id]);

  if (!removed.rowCount) {
    return res.status(404).json({
      message: 'Student is not assigned to you.'
    });
  }

  res.json({
    message: 'Student unassigned from your teacher account.'
  });
};

exports.getAnalytics = async (req, res) => {
  const courses = await db.query(`
    SELECT
      c.id,
      c.title,
      COUNT(DISTINCT u.id)::int AS student_count,
      COUNT(DISTINCT l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN users u
      ON u.assigned_teacher_id = $1
      AND u.role = 'student'
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE c.teacher_id = $1
    GROUP BY c.id
    ORDER BY c.title
  `, [req.session.user.id]);

  const submissions = await db.query(`
    SELECT
      COUNT(*)::int AS total_submissions,
      COUNT(*) FILTER (
        WHERE a.answer_status = 'pending'
      )::int AS pending_submissions,
      COUNT(*) FILTER (
        WHERE a.answer_status IN ('correct', 'partial', 'incorrect')
      )::int AS graded_submissions,
      COALESCE(AVG(a.marks_awarded), 0)::numeric AS average_mark
    FROM answers a
    JOIN users u
      ON u.id = a.user_id
      AND u.role = 'student'
    JOIN questions q ON q.id = a.question_id
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id = $1
      AND u.assigned_teacher_id = $1
  `, [req.session.user.id]);

  const students = await db.query(
    `SELECT COUNT(*)::int AS student_count
     FROM users
     WHERE assigned_teacher_id = $1
       AND role = 'student'`,
    [req.session.user.id]
  );

  res.json({
    classes: courses.rows,
    studentCount: students.rows[0].student_count,
    submissions: submissions.rows[0]
  });
};

exports.createCourse = async (req, res) => {
  const { title, slug, description, difficulty } = req.body || {};

  if (
    !validText(title, 160) ||
    !validSlug(slug) ||
    !validText(description, 2000) ||
    !['beginner', 'intermediate', 'advanced'].includes(difficulty)
  ) {
    return res.status(400).json({
      message: 'Enter a title, description, difficulty, and lowercase course slug.'
    });
  }

  try {
    const result = await db.query(`
      INSERT INTO courses
        (title, slug, description, difficulty, teacher_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, title, slug, description, difficulty
    `, [
      title.trim(),
      slug.trim().toLowerCase(),
      description.trim(),
      difficulty,
      req.session.user.id
    ]);

    res.status(201).json({ course: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A course with that slug already exists.'
      });
    }

    throw error;
  }
};

exports.getLessons = async (req, res) => {
  const result = await db.query(`
    SELECT
      l.id,
      l.title,
      l.slug,
      l.course_id,
      c.title AS course_title
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id = $1
    ORDER BY c.title, l.sort_order, l.id
  `, [req.session.user.id]);

  res.json({ lessons: result.rows });
};
