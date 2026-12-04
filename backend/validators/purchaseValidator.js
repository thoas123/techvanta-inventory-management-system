
const { body, param, query } = require("express-validator");

const createPurchaseValidator = [
    body("supplier_id")
        .isInt({ min: 1 })
        .withMessage("Valid supplier ID is required"),

    body("items")
        .isArray({ min: 1 })
        .withMessage("At least one purchase item is required"),

    body("items.*.product_id")
        .isInt({ min: 1 })
        .withMessage("Valid product ID is required"),

    body("items.*.quantity")
        .isInt({ min: 1 })
        .withMessage("Quantity must be at least 1"),

    body("items.*.unit_cost")
        .isFloat({ min: 0 })
        .withMessage("Unit cost must be zero or greater"),

    body("notes")
        .optional({ nullable: true })
        .isString()
        .withMessage("Notes must be text")
];


const purchaseIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid purchase ID")
];


const purchaseListValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 }),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 }),

    query("status")
        .optional()
        .isIn(["draft", "completed", "cancelled"])
];


module.exports = {
    createPurchaseValidator,
    purchaseIdValidator,
    purchaseListValidator
};
