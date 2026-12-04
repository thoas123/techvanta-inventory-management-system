const express = require("express");

const router = express.Router();

const {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserRole,
    updateUserStatus
} = require("../controllers/userController");

const {
    userIdValidator,
    getUsersValidator,
    createUserValidator,
    updateUserValidator,
    updateRoleValidator,
    updateStatusValidator
} = require("../validators/userValidator");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All user management routes require authentication
router.use(authenticateToken);

// Only administrators can manage users
router.use(authorizeRoles("admin"));

// GET all users
router.get("/", getUsersValidator, getAllUsers);

// CREATE user
router.post("/", createUserValidator, createUser);

// GET one user
router.get("/:id", userIdValidator, getUserById);

// UPDATE user information
router.put("/:id", updateUserValidator, updateUser);

// CHANGE user role
router.patch("/:id/role", updateRoleValidator, updateUserRole);

// ACTIVATE or DEACTIVATE user
router.patch("/:id/status", updateStatusValidator, updateUserStatus);

module.exports = router;