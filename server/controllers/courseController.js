
const pool = require("../config/database");

async function getCourses(req, res, next) {
    try {
        const result = await pool.query(`
            SELECT
                c.id,
                c.title,
                c.slug,
                c.description,
                c.difficulty,
                COUNT(DISTINCT l.id)::int AS lesson_count,
                COUNT(DISTINCT m.id)::int AS module_count
            FROM courses c
            LEFT JOIN course_modules m ON m.course_id = c.id
            LEFT JOIN lessons l
                ON l.module_id = m.id
               AND l.is_published = TRUE
            WHERE c.is_published = TRUE
            GROUP BY c.id
            ORDER BY c.id
        `);

        res.json({
            status: "success",
            courses: result.rows
        });
    } catch (error) {
        next(error);
    }
}

async function getCourse(req, res, next) {
    try {
        const { slug } = req.params;

        const courseResult = await pool.query(`
            SELECT id, title, slug, description, difficulty
            FROM courses
            WHERE slug = $1
              AND is_published = TRUE
            LIMIT 1
        `, [slug]);

        if (courseResult.rowCount === 0) {
            return res.status(404).json({
                status: "error",
                message: "Course not found."
            });
        }

        const course = courseResult.rows[0];

        const moduleResult = await pool.query(`
            SELECT
                m.id,
                m.title,
                m.description,
                m.sort_order,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'id', l.id,
                            'title', l.title,
                            'slug', l.slug,
                            'description', l.description,
                            'estimated_minutes', l.estimated_minutes,
                            'lesson_type', l.lesson_type
                        )
                        ORDER BY l.sort_order
                    ) FILTER (WHERE l.id IS NOT NULL),
                    '[]'::json
                ) AS lessons
            FROM course_modules m
            LEFT JOIN lessons l
                ON l.module_id = m.id
               AND l.is_published = TRUE
            WHERE m.course_id = $1
            GROUP BY m.id
            ORDER BY m.sort_order
        `, [course.id]);

        res.json({
            status: "success",
            course: {
                ...course,
                modules: moduleResult.rows
            }
        });
    } catch (error) {
        next(error);
    }
}

async function getLesson(req, res, next) {
    try {
        const { courseSlug, lessonSlug } = req.params;

        const result = await pool.query(`
            SELECT
                l.id,
                l.title,
                l.slug,
                l.description,
                l.content,
                l.estimated_minutes,
                l.lesson_type,
                c.title AS course_title,
                c.slug AS course_slug,
                m.title AS module_title
            FROM lessons l
            JOIN courses c ON c.id = l.course_id
            LEFT JOIN course_modules m ON m.id = l.module_id
            WHERE c.slug = $1
              AND l.slug = $2
              AND c.is_published = TRUE
              AND l.is_published = TRUE
            LIMIT 1
        `, [courseSlug, lessonSlug]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: "error",
                message: "Lesson not found."
            });
        }

        res.json({
            status: "success",
            lesson: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
}

async function getMyProgress(req, res, next) {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                status: "error",
                message: "Please log in."
            });
        }

        const result = await pool.query(`
            SELECT
                lp.lesson_id,
                lp.is_completed,
                lp.completed_at,
                l.slug,
                l.title
            FROM lesson_progress lp
            JOIN lessons l ON l.id = lp.lesson_id
            WHERE lp.user_id = $1
            ORDER BY lp.updated_at DESC
        `, [req.session.user.id]);

        res.json({
            status: "success",
            progress: result.rows
        });
    } catch (error) {
        next(error);
    }
}

async function completeLesson(req, res, next) {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                status: "error",
                message: "Please log in."
            });
        }

        const lessonId = Number(req.params.lessonId);

        if (!Number.isSafeInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                status: "error",
                message: "Invalid lesson ID."
            });
        }

        const lesson = await pool.query(`
            SELECT id
            FROM lessons
            WHERE id = $1
              AND is_published = TRUE
        `, [lessonId]);

        if (lesson.rowCount === 0) {
            return res.status(404).json({
                status: "error",
                message: "Published lesson not found."
            });
        }

        const result = await pool.query(`
            INSERT INTO lesson_progress
                (user_id, lesson_id, is_completed, completed_at)
            VALUES ($1, $2, TRUE, NOW())
            ON CONFLICT (user_id, lesson_id)
            DO UPDATE SET
                is_completed = TRUE,
                completed_at = COALESCE(
                    lesson_progress.completed_at,
                    NOW()
                ),
                updated_at = NOW()
            RETURNING lesson_id, is_completed, completed_at
        `, [req.session.user.id, lessonId]);

        res.json({
            status: "success",
            progress: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getCourses,
    getCourse,
    getLesson,
    getMyProgress,
    completeLesson
};
