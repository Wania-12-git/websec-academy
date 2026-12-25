
const db = require('../config/database');

const validText = (value, max) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const validId = value =>
  /^[1-9]\d*$/.test(String(value ?? ''));

const validSlug = value =>
  typeof value === 'string' &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());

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
      INSERT INTO courses
        (title, slug, description, difficulty, teacher_id)
      VALUES ($1, $2, $3, $4, NULL)
      RETURNING id, title, slug, description, difficulty
    `, [
      title.trim(),
      slug.trim().toLowerCase(),
      description.trim(),
      difficulty
    ]);

    return res.status(201).json({
      course: result.rows[0]
    });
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
      l.course_id,
      c.title AS course_title
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id IS NULL
    ORDER BY
      c.title ASC,
      l.sort_order ASC,
      l.title ASC,
      l.id ASC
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

    res.status(201).json({
      lesson: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'A lesson with that slug already exists in this course.'
      });
    }

    throw error;
  }
};

exports.createGlobalQuestion = async (req, res) => {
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

  const lesson = await db.query(`
    SELECT l.id
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE l.id = $1
      AND c.teacher_id IS NULL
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

  res.status(201).json({
    question: result.rows[0]
  });
};

exports.getUsers = async (req, res) => {
  const result = await db.query(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.assigned_teacher_id,
      t.name AS assigned_teacher_name,
      u.created_at
    FROM users u
    LEFT JOIN users t
      ON t.id = u.assigned_teacher_id
      AND t.role IN ('teacher', 'admin')
    ORDER BY
      CASE u.role
        WHEN 'admin' THEN 0
        WHEN 'teacher' THEN 1
        ELSE 2
      END,
      u.name,
      u.id
  `);

  res.json({ users: result.rows });
};

exports.getTeachers = async (req, res) => {
  const result = await db.query(`
    SELECT id, name, email
    FROM users
    WHERE role IN ('teacher', 'admin')
    ORDER BY name, id
  `);

  res.json({ teachers: result.rows });
};

exports.assignTeacher = async (req, res) => {
  const studentId = req.params.userId;
  const teacherId = req.body?.assignedTeacherId;

  if (
    !validId(studentId) ||
    (teacherId !== null &&
      teacherId !== '' &&
      !validId(teacherId))
  ) {
    return res.status(400).json({
      message: 'Choose a valid student and teacher.'
    });
  }

  const student = await db.query(
    "SELECT id FROM users WHERE id = $1 AND role = 'student'",
    [studentId]
  );

  if (!student.rowCount) {
    return res.status(404).json({
      message: 'Student account not found.'
    });
  }

  let normalizedTeacherId = null;

  if (teacherId !== null && teacherId !== '') {
    const teacher = await db.query(
      "SELECT id FROM users WHERE id = $1 AND role IN ('teacher', 'admin')",
      [teacherId]
    );

    if (!teacher.rowCount) {
      return res.status(404).json({
        message: 'Teacher account not found.'
      });
    }

    normalizedTeacherId = teacherId;
  }

  const updated = await db.query(`
    UPDATE users
    SET assigned_teacher_id = $1
    WHERE id = $2
      AND role = 'student'
    RETURNING id, name, email, assigned_teacher_id
  `, [normalizedTeacherId, studentId]);

  res.json({
    message: normalizedTeacherId
      ? 'Teacher assigned successfully.'
      : 'Teacher assignment removed.',
    student: updated.rows[0]
  });
};
