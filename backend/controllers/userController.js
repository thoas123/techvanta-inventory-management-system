
const { validationResult } = require("express-validator");
const bcrypt = require("bcrypt");

const userModel = require("../models/userModel");
const { createActivityLog } = require("../models/activityLogModel");

// Record user activity without interrupting the main operation
async function logUserActivity(req, action, user, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "user",
            entity_id: user.user_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("User activity logging failed:", error);
    }
}

function checkValidation(req, res) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        res.status(400).json({
            success: false,
            errors: errors.array()
        });

        return false;
    }

    return true;
}

// GET all users
async function getAllUsers(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const filters = {
            search: req.query.search || "",
            role: req.query.role || "",
            status: req.query.status || "",
            limit,
            offset
        };

        const users = await userModel.getAllUsers(filters);
        const total = await userModel.countUsers(filters);

        res.status(200).json({
            success: true,
            message: "Users retrieved successfully.",
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            data: users
        });
    } catch (error) {
        next(error);
    }
}

// GET one user
async function getUserById(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const user = await userModel.getUserById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
}

// CREATE user
async function createUser(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const {
            full_name,
            email,
            password,
            role
        } = req.body;

        const existingUser = await userModel.getUserByEmail(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "That email address is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const userId = await userModel.createUser({
            full_name,
            email,
            password: hashedPassword,
            role
        });

        const newUser = await userModel.getUserById(userId);

        await logUserActivity(
            req,
            "USER_CREATED",
            newUser,
            `Created user: ${newUser.full_name} (${newUser.email}), role: ${newUser.role}`
        );

        res.status(201).json({
            success: true,
            message: "User created successfully.",
            data: newUser
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "That email address is already registered."
            });
        }

        next(error);
    }
}

// UPDATE user information
async function updateUser(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const userId = Number(req.params.id);

        const existingUser = await userModel.getUserById(userId);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const affectedRows = await userModel.updateUser(
            userId,
            {
                full_name: req.body.full_name,
                email: req.body.email
            }
        );

        const updatedUser = await userModel.getUserById(userId);

        if (affectedRows > 0) {
            await logUserActivity(
                req,
                "USER_UPDATED",
                updatedUser,
                `Updated user information: ${updatedUser.full_name} (${updatedUser.email})`
            );
        }

        res.status(200).json({
            success: true,
            message: "User updated successfully.",
            data: updatedUser
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "That email address is already registered."
            });
        }

        next(error);
    }
}

// CHANGE user role
async function updateUserRole(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const existingUser = await userModel.getUserById(
            req.params.id
        );

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        await userModel.updateUserRole(
            req.params.id,
            req.body.role,
            req.user.user_id
        );

        const user = await userModel.getUserById(req.params.id);

        await logUserActivity(
            req,
            "USER_ROLE_CHANGED",
            user,
            `Changed role for ${user.full_name} from ${existingUser.role} to ${user.role}`
        );

        res.status(200).json({
            success: true,
            message: "User role updated successfully.",
            data: user
        });
    } catch (error) {
        if (
            error.message === "User not found." ||
            error.message.includes("last active administrator") ||
            error.message.includes("own administrator role")
        ) {
            return res.status(
                error.message === "User not found." ? 404 : 400
            ).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

// ACTIVATE or DEACTIVATE user
async function updateUserStatus(req, res, next) {
    if (!checkValidation(req, res)) return;

    try {
        const existingUser = await userModel.getUserById(
            req.params.id
        );

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        await userModel.updateUserStatus(
            req.params.id,
            req.body.status,
            req.user.user_id
        );

        const user = await userModel.getUserById(req.params.id);

        await logUserActivity(
            req,
            "USER_STATUS_CHANGED",
            user,
            `Changed account status for ${user.full_name} from ${existingUser.status} to ${user.status}`
        );

        res.status(200).json({
            success: true,
            message: "User account status updated successfully.",
            data: user
        });
    } catch (error) {
        if (
            error.message === "User not found." ||
            error.message.includes("last active administrator") ||
            error.message.includes("deactivate your own account")
        ) {
            return res.status(
                error.message === "User not found." ? 404 : 400
            ).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserRole,
    updateUserStatus
};
