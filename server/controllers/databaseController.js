
const pool = require("../config/database");

const testDatabase = async (req, res, next) => {
    try {
        const result = await pool.query(
            "SELECT NOW() AS current_time"
        );

        res.status(200).json({
            status: "success",
            message: "Database connected successfully!",
            databaseTime: result.rows[0].current_time
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { testDatabase };
