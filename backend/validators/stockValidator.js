
const { body, param, query } = require("express-validator");


// STOCK ADJUSTMENT VALIDATION
const stockAdjustmentValidator = [
    body("product_id")
        .isInt({ min: 1 })
        .withMessage("Valid product ID is required"),

    body("direction")
        .isIn(["IN", "OUT"])
        .withMessage("Direction must be IN or OUT"),

    body("quantity")
        .isInt({ min: 1 })
        .withMessage("Quantity must be at least 1"),

    body("notes")
        .trim()
        .notEmpty()
        .withMessage("Adjustment reason is required")
        .isLength({ max: 500 })
        .withMessage("Reason cannot exceed 500 characters")
];


// PRODUCT ID VALIDATION
const stockProductIdValidator = [
    param("productId")
        .isInt({ min: 1 })
        .withMessage("Invalid product ID")
];


// MOVEMENT HISTORY VALIDATION
const stockMovementValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be at least 1"),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100"),

    query("product_id")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Invalid product ID"),

    query("direction")
        .optional()
        .isIn(["IN", "OUT"])
        .withMessage("Direction must be IN or OUT"),

    query("movement_type")
        .optional()
        .isIn(["purchase", "sale", "adjustment", "return"])
        .withMessage("Invalid movement type")
];


module.exports = {
    stockAdjustmentValidator,
    stockProductIdValidator,
    stockMovementValidator
};
