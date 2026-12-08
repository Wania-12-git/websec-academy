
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

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const result = await pool.query(
            `SELECT id, name, email, password_hash, role
             FROM users
             WHERE LOWER(email) = $1
               AND is_active = TRUE`,
            [email]
        );

        const user = result.rows[0];

        // Use the same public error for unknown emails
        // and incorrect passwords.
        if (!user) {
            return res.status(401).json({
                status: "error",
                message: "Invalid email or password"
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                status: "error",
                message: "Invalid email or password"
            });
        }

        // Replace the old session ID after authentication.
        req.session.regenerate((error) => {
            if (error) {
                return next(error);
            }

            req.session.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            };

            req.session.save((saveError) => {
                if (saveError) {
                    return next(saveError);
                }

                res.status(200).json({
                    status: "success",
                    message: "Login successful",
                    user: req.session.user
                });
            });
        });
    } catch (error) {
        next(error);
    }
};
const logout = (req, res, next) => {
    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie("websec.sid", {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        });

        res.status(200).json({
            status: "success",
            message: "Logged out successfully"
        });
    });
};

module.exports = { register, login, logout };

