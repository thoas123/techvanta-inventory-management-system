
const { body, param, query } = require("express-validator");

// Validate user ID
const userIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("A valid user ID is required.")
];

// Validate user listing filters
const getUsersValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer."),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100."),

    query("search")
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage("Search cannot exceed 100 characters."),

    query("role")
        .optional()
        .isIn(["admin", "inventory_manager", "cashier"])
        .withMessage("Invalid user role."),

    query("status")
        .optional()
        .isIn(["active", "inactive"])
        .withMessage("Invalid user status.")
];

// Validate new user
const createUserValidator = [
    body("full_name")
        .trim()
        .notEmpty()
        .withMessage("Full name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Full name must contain between 2 and 100 characters."),

    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email address is required.")
        .isEmail()
        .withMessage("Enter a valid email address.")
        .normalizeEmail(),

    body("password")
        .notEmpty()
        .withMessage("Password is required.")
        .isLength({ min: 8 })
        .withMessage("Password must contain at least 8 characters.")
        .matches(/[A-Z]/)
        .withMessage("Password must contain an uppercase letter.")
        .matches(/[a-z]/)
        .withMessage("Password must contain a lowercase letter.")
        .matches(/[0-9]/)
        .withMessage("Password must contain a number."),

    body("role")
        .notEmpty()
        .withMessage("User role is required.")
        .isIn(["admin", "inventory_manager", "cashier"])
        .withMessage("Invalid user role.")
];

// Validate user information update
const updateUserValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("A valid user ID is required."),

    body("full_name")
        .trim()
        .notEmpty()
        .withMessage("Full name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Full name must contain between 2 and 100 characters."),

    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email address is required.")
        .isEmail()
        .withMessage("Enter a valid email address.")
        .normalizeEmail()
];

// Validate role update
const updateRoleValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("A valid user ID is required."),

    body("role")
        .notEmpty()
        .withMessage("User role is required.")
        .isIn(["admin", "inventory_manager", "cashier"])
        .withMessage("Invalid user role.")
];

// Validate account status update
const updateStatusValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("A valid user ID is required."),

    body("status")
        .notEmpty()
        .withMessage("Account status is required.")
        .isIn(["active", "inactive"])
        .withMessage("Status must be active or inactive.")
];

module.exports = {
    userIdValidator,
    getUsersValidator,
    createUserValidator,
    updateUserValidator,
    updateRoleValidator,
    updateStatusValidator
};
