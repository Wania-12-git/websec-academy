
const pool = require("../config/database");

const getLearningResources = async (req, res, next) => {
    try {
        const filters = req.validatedQuery || {};
        const conditions = ["is_published = TRUE"];
        const values = [];

        if (filters.topic) {
            values.push(filters.topic);
            conditions.push(`LOWER(topic) = LOWER($${values.length})`);
        }

        if (filters.type) {
            values.push(filters.type);
            conditions.push(`resource_type = $${values.length}`);
        }

        if (filters.search) {
            values.push(`%${filters.search}%`);
            conditions.push(
                `(title ILIKE $${values.length} OR description ILIKE $${values.length} OR provider ILIKE $${values.length})`
            );
        }

        values.push(50);

        const query = `
            SELECT
                id,
                title,
                description,
                url,
                provider,
                topic,
                resource_type,
                lesson_id
            FROM learning_resources
            WHERE ${conditions.join(" AND ")}
            ORDER BY topic ASC, title ASC
            LIMIT $${values.length}
        `;

        const result = await pool.query(query, values);

        res.status(200).json({
            status: "success",
            count: result.rows.length,
            resources: result.rows
        });
    } catch (error) {
        next(error);
    }
};

const getLearningTopics = async (req, res, next) => {
    try {
        const result = await pool.query(`
            SELECT DISTINCT topic
            FROM learning_resources
            WHERE is_published = TRUE
            ORDER BY topic ASC
        `);

        res.status(200).json({
            status: "success",
            topics: result.rows.map((row) => row.topic)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLearningResources,
    getLearningTopics
};
