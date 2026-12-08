
const bcrypt = require("bcrypt");
const pool = require("../config/database");

const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        // Hash the password before storing it.
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert using parameterized SQL.
        // The database assigns the default role: student.
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, role, created_at`,
            [name, email, passwordHash]
        );

        res.status(201).json({
            status: "success",
            message: "Account created successfully",
            user: result.rows[0]
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                status: "error",
                message: "An account with this email already exists"
            });
        }

        next(error);
    }
};

module.exports = { register };
