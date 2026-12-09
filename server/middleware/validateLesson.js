
const { z } = require("zod");

const lessonSchema = z.object({
    title: z.string().trim().min(3).max(150),
    description: z.string().trim().max(500).default(""),
    content: z.string().trim().min(1).max(20000)
}).strict();

const validateLesson = (req, res, next) => {
    const result = lessonSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            status: "error",
            message: "Invalid lesson information.",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    req.validatedLesson = result.data;
    next();
};

module.exports = validateLesson;
