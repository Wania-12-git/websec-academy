const db = require('../config/database');

exports.getAllCourses = async (req, res) => {
  const result = await db.query(`
    SELECT c.id, c.title, c.slug, c.description, c.difficulty,
           COUNT(l.id)::int AS lesson_count
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    GROUP BY c.id
    ORDER BY c.id
  `);
  res.json({ courses: result.rows });
};

exports.getCourseBySlug = async (req, res) => {
  const courseResult = await db.query('SELECT * FROM courses WHERE slug = $1', [req.params.slug]);
  if (!courseResult.rowCount) return res.status(404).json({ message: 'Course not found.' });

  const course = courseResult.rows[0];
  const lessonsResult = await db.query(
    `SELECT l.id, l.title, l.slug, l.description, l.sort_order,
            l.module_id, m.title AS module_title, m.slug AS module_slug,
            m.description AS module_description, m.sort_order AS module_sort_order
     FROM lessons l
     LEFT JOIN modules m ON m.id = l.module_id
     WHERE l.course_id = $1
     ORDER BY m.sort_order NULLS LAST, l.sort_order, l.id`,
    [course.id]
  );

  const modules = new Map();
  for (const lesson of lessonsResult.rows) {
    const key = lesson.module_id || `unassigned-${lesson.id}`;
    if (!modules.has(key)) {
      modules.set(key, {
        id: lesson.module_id,
        title: lesson.module_title || 'Course lessons',
        slug: lesson.module_slug || null,
        description: lesson.module_description || '',
        sort_order: lesson.module_sort_order || 0,
        lessons: []
      });
    }
    modules.get(key).lessons.push({
      id: lesson.id,
      title: lesson.title,
      slug: lesson.slug,
      description: lesson.description,
      sort_order: lesson.sort_order
    });
  }

  res.json({
    course: {
      ...course,
      modules: [...modules.values()].sort((a, b) => a.sort_order - b.sort_order),
      lessons: lessonsResult.rows.map(({ module_id, module_title, module_description, module_sort_order, module_slug, ...lesson }) => lesson)
    }
  });
};
