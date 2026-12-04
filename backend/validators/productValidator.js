
const { body, param, query } = require("express-validator");

const createProductValidator = [
    body("category_id")
        .isInt({ min: 1 })
        .withMessage("Valid category ID is required"),

    body("sku")
        .trim()
        .notEmpty()
        .withMessage("SKU is required")
        .isLength({ max: 50 })
        .withMessage("SKU cannot exceed 50 characters"),

    body("product_name")
        .trim()
        .notEmpty()
        .withMessage("Product name is required")
        .isLength({ max: 150 })
        .withMessage("Product name cannot exceed 150 characters"),

    body("description")
        .optional({ nullable: true })
        .isString()
        .withMessage("Description must be text"),

    body("cost_price")
        .isFloat({ min: 0 })
        .withMessage("Cost price must be zero or greater"),

    body("selling_price")
        .isFloat({ min: 0 })
        .withMessage("Selling price must be zero or greater"),

    body("quantity_on_hand")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Quantity must be zero or greater"),

    body("reorder_level")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Reorder level must be zero or greater")
];


const updateProductValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid product ID"),

    body("category_id")
        .isInt({ min: 1 })
        .withMessage("Valid category ID is required"),

    body("sku")
        .trim()
        .notEmpty()
        .isLength({ max: 50 }),

    body("product_name")
        .trim()
        .notEmpty()
        .isLength({ max: 150 }),

    body("description")
        .optional({ nullable: true })
        .isString(),

    body("cost_price")
        .isFloat({ min: 0 }),

    body("selling_price")
        .isFloat({ min: 0 }),

    body("reorder_level")
        .isInt({ min: 0 }),

    body("status")
        .isIn(["active", "inactive"])
        .withMessage("Invalid product status")
];


const productIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid product ID")
];


const listProductsValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be at least 1"),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100"),

    query("category_id")
        .optional()
        .isInt({ min: 1 }),

    query("status")
        .optional()
        .isIn(["active", "inactive"]),

    query("search")
        .optional()
        .isString()
        .isLength({ max: 100 })
];


module.exports = {
    createProductValidator,
    updateProductValidator,
    productIdValidator,
    listProductsValidator
};
