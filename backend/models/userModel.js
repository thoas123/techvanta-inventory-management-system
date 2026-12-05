
const pool = require("../config/db");

// Get a user by email
async function getUserByEmail(email) {
    const [rows] = await pool.execute(
        `SELECT
            user_id,
            full_name,
            email,
            role,
            status
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    return rows[0] || null;
}

// Get all users
async function getAllUsers(filters = {}) {
    const {
        search = "",
        role = "",
        status = "",
        limit = 10,
        offset = 0
    } = filters;

    // Validate pagination values
    const safeLimit = Math.max(
        1,
        Math.min(100, Number.parseInt(limit, 10) || 10)
    );

    const safeOffset = Math.max(
        0,
        Number.parseInt(offset, 10) || 0
    );

    let sql = `
        SELECT
            user_id,
            full_name,
            email,
            role,
            status,
            created_at,
            updated_at
        FROM users
        WHERE 1 = 1
    `;

    const params = [];

    if (search) {
        sql += ` AND (
            full_name LIKE ?
            OR email LIKE ?
        )`;

        params.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
        sql += " AND role = ?";
        params.push(role);
    }

    if (status) {
        sql += " AND status = ?";
        params.push(status);
    }

    // Apply pagination using validated numeric values
    sql += ` ORDER BY created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`;

    const [rows] = await pool.execute(sql, params);

    return rows;
}

// Count users
async function countUsers(filters = {}) {
    const {
        search = "",
        role = "",
        status = ""
    } = filters;

    let sql = `
        SELECT COUNT(*) AS total
        FROM users
        WHERE 1 = 1
    `;

    const params = [];

    if (search) {
        sql += ` AND (
            full_name LIKE ?
            OR email LIKE ?
        )`;

        params.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
        sql += " AND role = ?";
        params.push(role);
    }

    if (status) {
        sql += " AND status = ?";
        params.push(status);
    }

    const [rows] = await pool.execute(sql, params);

    return Number(rows[0].total);
}

// Get one user
async function getUserById(userId) {
    const [rows] = await pool.execute(
        `SELECT
            user_id,
            full_name,
            email,
            role,
            status,
            created_at,
            updated_at
         FROM users
         WHERE user_id = ?
         LIMIT 1`,
        [userId]
    );

    return rows[0] || null;
}

// Create user
async function createUser(userData) {
    const {
        full_name,
        email,
        password,
        role
    } = userData;

    const [result] = await pool.execute(
        `INSERT INTO users (
            full_name,
            email,
            password,
            role,
            status
        )
        VALUES (?, ?, ?, ?, 'active')`,
        [full_name, email, password, role]
    );

    return result.insertId;
}

// Update user information
async function updateUser(userId, userData) {
    const {
        full_name,
        email
    } = userData;

    const [result] = await pool.execute(
        `UPDATE users
         SET
            full_name = ?,
            email = ?,
            updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?`,
        [full_name, email, userId]
    );

    return result.affectedRows;
}

// Update user role
async function updateUserRole(userId, newRole, currentUserId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [users] = await connection.execute(
            `SELECT user_id, role, status
             FROM users
             WHERE user_id = ?
             FOR UPDATE`,
            [userId]
        );

        if (users.length === 0) {
            throw new Error("User not found.");
        }

        const targetUser = users[0];

        if (
            Number(userId) === Number(currentUserId) &&
            targetUser.role === "admin" &&
            newRole !== "admin"
        ) {
            throw new Error(
                "You cannot remove your own administrator role."
            );
        }

        if (
            targetUser.role === "admin" &&
            targetUser.status === "active" &&
            newRole !== "admin"
        ) {
            const [admins] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'admin'
                 AND status = 'active'`
            );

            if (Number(admins[0].total) <= 1) {
                throw new Error(
                    "You cannot change the role of the last active administrator."
                );
            }
        }

        await connection.execute(
            `UPDATE users
             SET role = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = ?`,
            [newRole, userId]
        );

        await connection.commit();

        return true;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

// Activate or deactivate user
async function updateUserStatus(userId, newStatus, currentUserId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [users] = await connection.execute(
            `SELECT user_id, role, status
             FROM users
             WHERE user_id = ?
             FOR UPDATE`,
            [userId]
        );

        if (users.length === 0) {
            throw new Error("User not found.");
        }

        const targetUser = users[0];

        if (
            Number(userId) === Number(currentUserId) &&
            newStatus === "inactive"
        ) {
            throw new Error(
                "You cannot deactivate your own account."
            );
        }

        if (
            targetUser.role === "admin" &&
            targetUser.status === "active" &&
            newStatus === "inactive"
        ) {
            const [admins] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'admin'
                 AND status = 'active'`
            );

            if (Number(admins[0].total) <= 1) {
                throw new Error(
                    "You cannot deactivate the last active administrator."
                );
            }
        }

        await connection.execute(
            `UPDATE users
             SET status = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = ?`,
            [newStatus, userId]
        );

        await connection.commit();

        return true;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

module.exports = {
    getUserByEmail,
    getAllUsers,
    countUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserRole,
    updateUserStatus
};
