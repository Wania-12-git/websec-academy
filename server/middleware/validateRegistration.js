const { z } = require("zod");

const registrationSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Name is required")
        .max(100, "Name is too long"),

    email: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(255)
        .transform((email) => email.toLowerCase()),

    password: z.string()
        .min(12, "Password must be at least 12 characters")
        .refine(
            (password) =>
                Buffer.byteLength(password, "utf8") <= 72,
            "Password must not exceed 72 UTF-8 bytes"
        )
}).strict();

const validateRegistration = (req, res, next) => {
    const result = registrationSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            status: "error",
            message: "Invalid registration details",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    req.body = result.data;
    next();
};

module.exports = validateRegistration;