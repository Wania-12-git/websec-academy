
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        const user = req.session && req.session.user;

        if (!user) {
            return res.status(401).json({
                status: "error",
                message: "You must log in first."
            });
        }

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({
                status: "error",
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
};

module.exports = authorizeRoles;
