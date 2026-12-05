
const pool = require("../config/db");

// CREATE activity log
async function createActivityLog({
    user_id,
    action,
    entity_type = null,
    entity_id = null,
    details = null,
    ip_address = null
}) {
    const sql = `
        INSERT INTO activity_logs (
            user_id,
            action,
            entity_type,
            entity_id,
            details,
            ip_address
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(sql, [
        user_id || null,
        action,
        entity_type,
        entity_id,
        details,
        ip_address
    ]);

    return result.insertId;
}


// BUILD activity log filters
function buildActivityLogFilters(filters = {}) {
    const conditions = [];
    const values = [];

    const {
        search,
        user_id,
        action,
        entity_type,
        from,
        to
    } = filters;

    if (search) {
        conditions.push(`
            (
                al.action LIKE ?
                OR al.entity_type LIKE ?
                OR al.details LIKE ?
                OR al.ip_address LIKE ?
                OR u.full_name LIKE ?
            )
        `);

        const searchValue = `%${search}%`;

        values.push(
            searchValue,
            searchValue,
            searchValue,
            searchValue,
            searchValue
        );
    }

    if (user_id) {
        conditions.push("al.user_id = ?");
        values.push(Number(user_id));
    }

    if (action) {
        conditions.push("al.action = ?");
        values.push(action);
    }

    if (entity_type) {
        conditions.push("al.entity_type = ?");
        values.push(entity_type);
    }

    if (from) {
        conditions.push("al.created_at >= ?");
        values.push(`${from} 00:00:00`);
    }

    if (to) {
        conditions.push("al.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
        values.push(to);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    return {
        whereClause,
        values
    };
}


// GET activity logs with filtering and pagination
async function getActivityLogs(filters = {}) {
    const {
        limit = 20,
        offset = 0
    } = filters;

    // Validate pagination values
    const safeLimit = Number(limit);
    const safeOffset = Number(offset);

    if (
        !Number.isSafeInteger(safeLimit) ||
        safeLimit < 1 ||
        safeLimit > 100
    ) {
        throw new Error("Invalid activity log page limit");
    }

    if (
        !Number.isSafeInteger(safeOffset) ||
        safeOffset < 0
    ) {
        throw new Error("Invalid activity log page offset");
    }

    const {
        whereClause,
        values
    } = buildActivityLogFilters(filters);

    const sql = `
        SELECT
            al.log_id,
            al.user_id,
            u.full_name,
            al.action,
            al.entity_type,
            al.entity_id,
            al.details,
            al.ip_address,
            al.created_at
        FROM activity_logs al
        LEFT JOIN users u
            ON al.user_id = u.user_id
        ${whereClause}
        ORDER BY al.created_at DESC, al.log_id DESC
        LIMIT ${safeLimit} OFFSET ${safeOffset}
    `;

    const [rows] = await pool.execute(sql, values);

    return rows;
}


// COUNT filtered activity logs
async function countActivityLogs(filters = {}) {
    const {
        whereClause,
        values
    } = buildActivityLogFilters(filters);

    const sql = `
        SELECT COUNT(*) AS total
        FROM activity_logs al
        LEFT JOIN users u
            ON al.user_id = u.user_id
        ${whereClause}
    `;

    const [rows] = await pool.execute(sql, values);

    return Number(rows[0].total);
}


module.exports = {
    createActivityLog,
    getActivityLogs,
    countActivityLogs
};
