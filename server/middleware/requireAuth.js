
const requireAuth = (req, res, next) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            status: "error",
            message: "You must log in to access this resource."
        });
    }

    next();
};

module.exports = requireAuth;
