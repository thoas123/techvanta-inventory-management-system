
const activityLogModel = require("../models/activityLogModel");

// Validate YYYY-MM-DD dates, including actual calendar validity
function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

// GET all activity logs with filtering and pagination
async function getAllActivityLogs(req, res, next) {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);

        const requestedLimit = Number(req.query.limit) || 20;
        const limit = Math.min(100, Math.max(1, requestedLimit));

        const offset = (page - 1) * limit;

        const search = String(req.query.search || "").trim();

        if (search.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search must not exceed 100 characters."
            });
        }

        // Validate user ID
        let user_id = null;

        if (req.query.user_id !== undefined && req.query.user_id !== "") {
            user_id = Number(req.query.user_id);

            if (!Number.isInteger(user_id) || user_id < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user ID."
                });
            }
        }

        const action = String(req.query.action || "").trim();
        const entity_type = String(req.query.entity_type || "").trim();

        if (action.length > 64 || entity_type.length > 64) {
            return res.status(400).json({
                success: false,
                message: "Invalid action or entity type filter."
            });
        }

        // Validate date filters
        const from = String(req.query.from || "").trim();
        const to = String(req.query.to || "").trim();

        if (from && !isValidDate(from)) {
            return res.status(400).json({
                success: false,
                message: "Invalid start date. Use YYYY-MM-DD."
            });
        }

        if (to && !isValidDate(to)) {
            return res.status(400).json({
                success: false,
                message: "Invalid end date. Use YYYY-MM-DD."
            });
        }

        if (from && to && from > to) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be later than end date."
            });
        }

        // All filters passed to both model functions
        const filters = {
            search,
            user_id,
            action,
            entity_type,
            from,
            to,
            limit,
            offset
        };

        const [logs, total] = await Promise.all([
            activityLogModel.getActivityLogs(filters),
            activityLogModel.countActivityLogs(filters)
        ]);

        res.status(200).json({
            success: true,
            message: "Activity logs retrieved successfully.",
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            filters: {
                search,
                user_id,
                action,
                entity_type,
                from,
                to
            },
            data: logs
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    getAllActivityLogs
};
