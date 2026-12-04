
const pool = require("../config/db");
const bcrypt = require("bcrypt");

const generateToken = require("../utils/generateToken");
const { createActivityLog } = require("../models/activityLogModel");

// REGISTER USER
async function registerUser(req, res, next) {
    try {
        const { full_name, email, password } = req.body;

        // Check whether email already exists
        const [existingUsers] = await pool.execute(
            "SELECT user_id FROM users WHERE email = ?",
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email address is already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Public registration must never grant administrative roles
        const [result] = await pool.execute(
            `INSERT INTO users
                (full_name, email, password, role, status)
             VALUES (?, ?, ?, 'cashier', 'active')`,
            [full_name, email, hashedPassword]
        );

        const user = {
            user_id: result.insertId,
            full_name,
            email,
            role: "cashier"
        };

        // Record registration activity
        try {
            await createActivityLog({
                user_id: user.user_id,
                action: "USER_REGISTERED",
                entity_type: "user",
                entity_id: user.user_id,
                details: `New cashier account registered: ${email}`,
                ip_address: req.ip
            });
        } catch (logError) {
            console.error("Registration activity logging failed:", logError);
        }

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            token,
            user
        });

    } catch (error) {
        next(error);
    }
}

// LOGIN USER
async function loginUser(req, res, next) {
    try {
        const { email, password } = req.body;

        // Find user by email
        const [users] = await pool.execute(
            `SELECT user_id, full_name, email, password, role, status
             FROM users
             WHERE email = ?`,
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        // Check account status
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive"
            });
        }

        // Compare passwords
        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Record successful login
        try {
            await createActivityLog({
                user_id: user.user_id,
                action: "USER_LOGIN",
                entity_type: "user",
                entity_id: user.user_id,
                details: `${user.full_name} logged into the system`,
                ip_address: req.ip
            });
        } catch (logError) {
            console.error("Login activity logging failed:", logError);
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
}

// GET CURRENT USER
async function getCurrentUser(req, res, next) {
    try {
        const [users] = await pool.execute(
            `SELECT user_id, full_name, email, role, status, created_at
             FROM users
             WHERE user_id = ?`,
            [req.user.user_id]
        );

        if (users.length === 0 || users[0].status !== "active") {
            return res.status(401).json({
                success: false,
                message: "User account is unavailable"
            });
        }

        return res.status(200).json({
            success: true,
            user: users[0]
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser
};
