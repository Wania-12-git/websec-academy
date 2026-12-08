
const errorHandler = (err, req, res, next) => {
    console.error("Application error:", err);

    const statusCode =
        Number.isInteger(err.statusCode) &&
        err.statusCode >= 400 &&
        err.statusCode <= 599
            ? err.statusCode
            : 500;

    const message =
        err.expose === true
            ? err.message
            : "Internal server error";

    res.status(statusCode).json({
        status: "error",
        message
    });
};

module.exports = errorHandler;
