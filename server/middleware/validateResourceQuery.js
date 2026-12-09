
const { z } = require("zod");

const resourceQuerySchema = z.object({
    topic: z.string().trim().min(1).max(100).optional(),
    type: z.enum([
        "article",
        "documentation",
        "tutorial",
        "video",
        "course",
        "lab"
    ]).optional(),
    search: z.string().trim().min(1).max(100).optional()
}).strict();

const validateResourceQuery = (req, res, next) => {
    const result = resourceQuerySchema.safeParse(req.query);

    if (!result.success) {
        return res.status(400).json({
            status: "error",
            message: "Invalid learning resource filters.",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    req.validatedQuery = result.data;
    next();
};

module.exports = validateResourceQuery;
