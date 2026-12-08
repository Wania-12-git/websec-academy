
const notFound = (req, res, next) => {
    const error = new Error(
        `Route not found: ${req.path}`
    );

    error.statusCode = 404;
    error.expose = true;

    next(error);
};

module.exports = notFound;
