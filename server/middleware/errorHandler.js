const errorHandler = (err, req, res, next) => {
    console.error("Application error:", err);

    const possibleStatus = err.statusCode || err.status;

    const statusCode =
        Number.isInteger(possibleStatus) &&
        possibleStatus >= 400 &&
        possibleStatus <= 599
            ? possibleStatus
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