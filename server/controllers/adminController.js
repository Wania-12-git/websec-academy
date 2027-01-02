const db = require('../config/database');

const validText = (value, max) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
const validId = value => /^[1-9]\d*$/.test(String(value ?? ''));
const validSlug = value =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());

exports.getGlobalCourses = async (req, res) => {
  const result = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty,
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
  if (!validText(title, 160) || !validSlug(slug) || !validText(description, 2000) ||
      !['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
    return res.status(400).json({ message: 'Enter valid course details.' });
  }
  try {
    const result = await db.query(`
      INSERT INTO courses (title, slug, description, difficulty, teacher_id)
      VALUES ($1, $2, $3, $4, NULL)
      RETURNING id, title, slug, description, difficulty
    `, [title.trim(), slug.trim().toLowerCase(), description.trim(), difficulty]);
    return res.status(201).json({ course: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'A course with that slug already exists.' });
    throw error;
  }
};

// This endpoint supplies the lesson selector used by the question form.
exports.getGlobalLessons = async (req, res) => {
  const result = await db.query(`
    SELECT l.id, l.title, l.slug, l.course_id, c.title AS course_title
    FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE c.teacher_id IS NULL
    ORDER BY c.title ASC, l.sort_order ASC, l.title ASC, l.id ASC
  `);
  res.json({ lessons: result.rows });
};

exports.createGlobalLesson = async (req, res) => {
  const { courseId, title, slug, description, content } = req.body || {};
  if (!validId(courseId) || !validText(title, 160) || !validSlug(slug) ||
      !validText(description, 1000) || !validText(content, 30000)) {
    return res.status(400).json({ message: 'Enter valid lesson details.' });
  }
  const owner = await db.query(
    'SELECT id FROM courses WHERE id = $1 AND teacher_id IS NULL', [courseId]
  );
  if (!owner.rowCount) return res.status(404).json({ message: 'Global course not found.' });

  try {
    const result = await db.query(`
      INSERT INTO lessons (course_id, title, slug, description, content, sort_order)
      VALUES ($1, $2, $3, $4, $5,
        COALESCE((SELECT MAX(sort_order) + 1 FROM lessons WHERE course_id = $1), 1))
      RETURNING id, course_id, title, slug, description, sort_order
    `, [courseId, title.trim(), slug.trim().toLowerCase(), description.trim(), content.trim()]);
    res.status(201).json({ lesson: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'A lesson with that slug already exists in this course.' });
    throw error;
  }
};

exports.createGlobalQuestion = async (req, res) => {
  const { lessonId, questionText, expectedAnswer, maxMarks, questionType, options, settings, explanation } = req.body || {};
  const marks = Number(maxMarks);
  const safeOptions = options === undefined ? [] : options;
  const safeSettings = settings === undefined ? {} : settings;
  if (!validId(lessonId) || !validText(questionText, 2000) ||
      !Number.isInteger(marks) || marks < 1 || marks > 100 ||
      (expectedAnswer != null && (typeof expectedAnswer !== 'string' || expectedAnswer.length > 5000)) ||
      (explanation != null && (typeof explanation !== 'string' || explanation.length > 5000)) ||
      !Array.isArray(safeOptions) || !safeOptions.every(x => typeof x === 'string' && x.length <= 500) ||
      !safeSettings || typeof safeSettings !== 'object' || Array.isArray(safeSettings)) {
    return res.status(400).json({ message: 'Enter valid question details.' });
  }
  const type = typeof questionType === 'string' && questionType.trim()
    ? questionType.trim().toLowerCase() : 'short_answer';
  const lesson = await db.query(`
    SELECT l.id FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE l.id = $1 AND c.teacher_id IS NULL
  `, [lessonId]);
  if (!lesson.rowCount) return res.status(404).json({ message: 'Global lesson not found.' });

  const result = await db.query(`
    INSERT INTO questions (
      lesson_id, question_text, options, correct_answer, explanation,
      expected_answer, max_marks, question_type, settings
    ) VALUES ($1, $2, $3::jsonb, NULL, $4, $5, $6, $7, $8::jsonb)
    RETURNING id, lesson_id, question_text, question_type, options, max_marks
  `, [lessonId, questionText.trim(), JSON.stringify(safeOptions), String(explanation ?? ''),
      String(expectedAnswer ?? ''), marks, type, JSON.stringify(safeSettings)]);
  res.status(201).json({ question: result.rows[0] });
};
