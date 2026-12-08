const { z } = require("zod");

const loginSchema = z.object({
    email: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(255)
        .transform((email) => email.toLowerCase()),

    password: z.string()
        .min(1, "Password is required")
        .refine(
            (password) =>
                Buffer.byteLength(password, "utf8") <= 72,
            "Invalid login details"
        )
}).strict();

const validateLogin = (req, res, next) => {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            status: "error",
            message: "Invalid login details"
        });
    }

    req.body = result.data;
    next();
};

module.exports = validateLogin;