
const pool = require("../config/database");

const getPublishedLessons = async (req, res, next) => {
    try {
        const result = await pool.query(`
            SELECT id, title, slug, description, created_at, updated_at
            FROM lessons
            WHERE is_published = TRUE
            ORDER BY created_at DESC
        `);

        res.status(200).json({
            status: "success",
            count: result.rows.length,
            lessons: result.rows
        });
    } catch (error) {
        next(error);
    }
};

const getManagedLessons = async (req, res, next) => {
    try {
        const user = req.session.user;

        const result = await pool.query(
            `SELECT id, title, slug, description, is_published,
                    created_at, updated_at
             FROM lessons
             WHERE ($1 = 'admin' OR created_by = $2)
             ORDER BY updated_at DESC`,
            [user.role, user.id]
        );

        res.status(200).json({
            status: "success",
            count: result.rows.length,
            lessons: result.rows
        });
    } catch (error) {
        next(error);
    }
};

const getLessonById = async (req, res, next) => {
    try {
        const user = req.session.user;

        const result = await pool.query(
            `SELECT id, title, slug, description, content,
                    is_published, created_by
             FROM lessons
             WHERE id = $1
             AND (
                 is_published = TRUE
                 OR $2 = 'admin'
                 OR created_by = $3
             )`,
            [req.params.id, user.role, user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Lesson not found."
            });
        }

        res.status(200).json({
            status: "success",
            lesson: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

const createLesson = async (req, res, next) => {
    try {
        const { title, description, content } = req.validatedLesson;
        const user = req.session.user;

        const slug = `${Date.now()}-${Math.random()
            .toString(36).slice(2, 10)}`;

        const result = await pool.query(
            `INSERT INTO lessons
                (title, slug, description, content, created_by)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, title, slug, description,
                       is_published, created_at`,
            [title, slug, description, content, user.id]
        );

        res.status(201).json({
            status: "success",
            message: "Lesson created successfully.",
            lesson: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

const updateLesson = async (req, res, next) => {
    try {
        const { title, description, content } = req.validatedLesson;
        const user = req.session.user;

        const result = await pool.query(
            `UPDATE lessons
             SET title = $1,
                 description = $2,
                 content = $3,
                 updated_at = NOW()
             WHERE id = $4
             AND ($5 = 'admin' OR created_by = $6)
             RETURNING id, title, slug, description,
                       is_published, updated_at`,
            [
                title,
                description,
                content,
                req.params.id,
                user.role,
                user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Lesson not found or you cannot edit it."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Lesson updated successfully.",
            lesson: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

const setLessonPublished = (published) => {
    return async (req, res, next) => {
        try {
            const user = req.session.user;

            const result = await pool.query(
                `UPDATE lessons
                 SET is_published = $1,
                     updated_at = NOW()
                 WHERE id = $2
                 AND ($3 = 'admin' OR created_by = $4)
                 RETURNING id, title, is_published`,
                [published, req.params.id, user.role, user.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    status: "error",
                    message: "Lesson not found or you cannot manage it."
                });
            }

            res.status(200).json({
                status: "success",
                message: published
                    ? "Lesson published successfully."
                    : "Lesson unpublished successfully.",
                lesson: result.rows[0]
            });
        } catch (error) {
            next(error);
        }
    };
};

module.exports = {
    getPublishedLessons,
    getManagedLessons,
    getLessonById,
    createLesson,
    updateLesson,
    publishLesson: setLessonPublished(true),
    unpublishLesson: setLessonPublished(false)
};
