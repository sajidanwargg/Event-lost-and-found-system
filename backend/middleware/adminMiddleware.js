// Middleware to check administrator access
const admin = (req, res, next) => {

    // Check whether user is logged in and has admin role
    if (req.user && req.user.role === "admin") {
        return next();
    }

    // Deny access if user is not an administrator
    return res.status(403).json({
        success: false,
        message: "Access denied. Administrator privileges required."
    });
};

module.exports = admin;