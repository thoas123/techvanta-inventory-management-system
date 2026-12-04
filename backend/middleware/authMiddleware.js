const jwt = require("jsonwebtoken");
const pool = require("../config/db");

async function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication token is required."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Get the user's latest information from the database
        const [rows] = await pool.execute(
            `
            SELECT
                user_id,
                full_name,
                email,
                role,
                status
            FROM users
            WHERE user_id = ?
            `,
            [decoded.user_id]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }

        const user = rows[0];

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated."
            });
        }

        // Use the current database role, not the old JWT role
        req.user = user;

        next();

    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(403).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }

        next(error);
    }
}

// Restrict access to specified roles
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
}

module.exports = {
    authenticateToken,
    authorizeRoles
};