
const db = require('../config/database');

const validText = (value, max) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const validId = value => /^[1-9]\d*$/.test(String(value ?? ''));

const validSlug = value =>
  typeof value === 'string' &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());

const QUESTION_TYPES = [
  'short_answer',
  'code_response',
  'multiple_choice',
  'true_false'
];

exports.getGlobalCourses = async (req, res) => {
  const result = await db.query(`
    SELECT
      c.id,
      c.title,
      c.slug,
      c.description,
      c.difficulty,
      COUNT(l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    WHERE c.teacher_id IS NULL
    GROUP BY c.id
    ORDER BY c.title ASC
  `);

  res.json({ courses: result.rows });
};

exports.createGlobalCourse = async (req, res) => {
  const { title, slug, description, difficulty } = req.body || {};

  if (
    !validText(title, 160) ||
    !validSlug(slug) ||
    !validText(description, 2000) ||
    !['beginner', 'intermediate', 'advanced'].includes(difficulty)
  ) {
    return res.status(400).json({
      message: 'Enter valid course details.'
    });
  }

  try {
    const result = await db.query(`
      INSERT INTO courses (
        title, slug, description, difficulty, teacher_id
      )
      VALUES ($1, $2, $3, $4, NULL)
      RETURNING id, title, slug, description, difficulty
    `, [
      title.trim(),
      slug.trim().toLowerCase(),
      description.trim(),
      difficulty
    ]);

    return res.status(201).json({ course: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A course with that slug already exists.'
      });
    }
    throw error;
  }
};

exports.getGlobalLessons = async (req, res) => {
  const result = await db.query(`
    SELECT
      l.id,
      l.title,
      l.slug,
      l.description,
      l.content,
      l.course_id,
      l.sort_order,
      c.title AS course_title
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id IS NULL
    ORDER BY c.title ASC, l.sort_order ASC, l.id ASC
  `);

  res.json({ lessons: result.rows });
};

exports.createGlobalLesson = async (req, res) => {
  const { courseId, title, slug, description, content } = req.body || {};

  if (
    !validId(courseId) ||
    !validText(title, 160) ||
    !validSlug(slug) ||
    !validText(description, 1000) ||
    !validText(content, 30000)
  ) {
    return res.status(400).json({
      message: 'Enter valid lesson details.'
    });
  }

  const owner = await db.query(
    'SELECT id FROM courses WHERE id = $1 AND teacher_id IS NULL',
    [courseId]
  );

  if (!owner.rowCount) {
    return res.status(404).json({
      message: 'Global course not found.'
    });
  }

  try {
    const result = await db.query(`
      INSERT INTO lessons (
        course_id, title, slug, description, content, sort_order
      )
      VALUES (
        $1, $2, $3, $4, $5,
        COALESCE(
          (SELECT MAX(sort_order) + 1 FROM lessons WHERE course_id = $1),
          1
        )
      )
      RETURNING id, course_id, title, slug, description, content, sort_order
    `, [
      courseId,
      title.trim(),
      slug.trim().toLowerCase(),
      description.trim(),
      content.trim()
    ]);

    return res.status(201).json({ lesson: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A lesson with that slug already exists in this course.'
      });
    }
    throw error;
  }
};

exports.getGlobalQuestions = async (req, res) => {
  const result = await db.query(`
    SELECT
      q.id,
      q.lesson_id,
      q.question_text,
      q.options,
      q.correct_answer,
      q.explanation,
      q.max_marks,
      q.expected_answer,
      q.question_type,
      q.settings,
      l.title AS lesson_title,
      l.course_id,
      c.title AS course_title
    FROM questions q
    JOIN lessons l ON l.id = q.lesson_id
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id IS NULL
    ORDER BY c.title ASC, l.sort_order ASC, q.id ASC
  `);

  res.json({ questions: result.rows });
};

exports.createGlobalQuestion = async (req, res) => {
  const {
    lessonId,
    questionText,
    expectedAnswer,
    correctAnswer,
    maxMarks,
    questionType,
    options,
    settings,
    explanation
  } = req.body || {};

  const marks = Number(maxMarks);
  const safeOptions = options === undefined ? [] : options;
  const safeSettings = settings === undefined ? {} : settings;
  const type = typeof questionType === 'string'
    ? questionType.trim().toLowerCase()
    : 'short_answer';

  if (
    !validId(lessonId) ||
    !validText(questionText, 2000) ||
    !Number.isInteger(marks) ||
    marks < 1 ||
    marks > 100 ||
    !QUESTION_TYPES.includes(type) ||
    (expectedAnswer != null &&
      (typeof expectedAnswer !== 'string' || expectedAnswer.length > 5000)) ||
    (correctAnswer != null &&
      (typeof correctAnswer !== 'string' || correctAnswer.length > 5000)) ||
    (explanation != null &&
      (typeof explanation !== 'string' || explanation.length > 5000)) ||
    !Array.isArray(safeOptions) ||
    !safeOptions.every(
      option => typeof option === 'string' && option.length <= 500
    ) ||
    !safeSettings ||
    typeof safeSettings !== 'object' ||
    Array.isArray(safeSettings)
  ) {
    return res.status(400).json({
      message: 'Enter valid question details.'
    });
  }

  if (type === 'multiple_choice' && safeOptions.length < 2) {
    return res.status(400).json({
      message: 'Multiple-choice questions require at least two options.'
    });
  }

  const lesson = await db.query(`
    SELECT l.id
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE l.id = $1 AND c.teacher_id IS NULL
  `, [lessonId]);

  if (!lesson.rowCount) {
    return res.status(404).json({
      message: 'Global lesson not found.'
    });
  }

  const result = await db.query(`
    INSERT INTO questions (
      lesson_id,
      question_text,
      options,
      correct_answer,
      explanation,
      max_marks,
      expected_answer,
      question_type,
      settings
    )
    VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7, $8, $9::jsonb)
    RETURNING
      id,
      lesson_id,
      question_text,
      options,
      correct_answer,
      explanation,
      max_marks,
      expected_answer,
      question_type,
      settings
  `, [
    lessonId,
    questionText.trim(),
    safeOptions.length ? JSON.stringify(safeOptions) : null,
    typeof correctAnswer === 'string' && correctAnswer.trim()
      ? correctAnswer.trim()
      : null,
    typeof explanation === 'string' ? explanation.trim() : '',
    marks,
    typeof expectedAnswer === 'string' ? expectedAnswer.trim() : '',
    type,
    JSON.stringify(safeSettings)
  ]);

  return res.status(201).json({ question: result.rows[0] });
};

exports.getUsers = async (req, res) => {
  const result = await db.query(`
    SELECT
      s.id,
      s.name,
      s.email,
      s.role,
      s.created_at,
      s.assigned_teacher_id,
      t.name AS assigned_teacher_name
    FROM users s
    LEFT JOIN users t ON t.id = s.assigned_teacher_id
    WHERE s.role = 'student'
    ORDER BY s.name ASC, s.id ASC
  `);

  res.json({ users: result.rows });
};

exports.getTeachers = async (req, res) => {
  const result = await db.query(`
    SELECT id, name, email, created_at
    FROM users
    WHERE role = 'teacher'
    ORDER BY name ASC, id ASC
  `);

  res.json({ teachers: result.rows });
};

exports.assignTeacher = async (req, res) => {
  const studentId = req.params.userId;
  const { teacherId } = req.body || {};

  if (!validId(studentId)) {
    return res.status(400).json({
      message: 'Invalid student account.'
    });
  }

  if (teacherId !== null && !validId(teacherId)) {
    return res.status(400).json({
      message: 'Choose a valid teacher or remove the assignment.'
    });
  }

  if (teacherId !== null) {
    const teacher = await db.query(
      "SELECT id FROM users WHERE id = $1 AND role = 'teacher'",
      [teacherId]
    );

    if (!teacher.rowCount) {
      return res.status(404).json({
        message: 'Teacher account not found.'
      });
    }
  }

  const result = await db.query(`
    UPDATE users
    SET assigned_teacher_id = $1
    WHERE id = $2 AND role = 'student'
    RETURNING id, name, email, assigned_teacher_id
  `, [teacherId, studentId]);

  if (!result.rowCount) {
    return res.status(404).json({
      message: 'Student account not found.'
    });
  }

  return res.json({
    message: teacherId
      ? 'Teacher assigned successfully.'
      : 'Teacher assignment removed.',
    user: result.rows[0]
  });
};
