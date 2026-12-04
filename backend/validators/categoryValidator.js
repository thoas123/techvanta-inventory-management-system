
const { body, param, query } = require("express-validator");

const createCategoryValidator = [
    body("category_name")
        .trim()
        .notEmpty()
        .withMessage("Category name is required")
        .isLength({ max: 100 })
        .withMessage("Category name cannot exceed 100 characters"),

    body("description")
        .optional({ nullable: true })
        .isString()
        .withMessage("Description must be text")
];


const updateCategoryValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid category ID"),

    body("category_name")
        .trim()
        .notEmpty()
        .withMessage("Category name is required")
        .isLength({ max: 100 }),

    body("description")
        .optional({ nullable: true })
        .isString()
];


const categoryIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid category ID")
];


const searchCategoryValidator = [
    query("search")
        .optional()
        .isString()
        .isLength({ max: 100 })
];


module.exports = {
    createCategoryValidator,
    updateCategoryValidator,
    categoryIdValidator,
    searchCategoryValidator
};
