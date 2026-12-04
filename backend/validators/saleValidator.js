
const { body, param, query } = require("express-validator");

const createSaleValidator = [
    body("items")
        .isArray({ min: 1 })
        .withMessage("At least one product is required"),

    body("items.*.product_id")
        .isInt({ min: 1 })
        .withMessage("Valid product ID is required"),

    body("items.*.quantity")
        .isInt({ min: 1 })
        .withMessage("Quantity must be at least 1"),

    body("payment_method")
        .isIn(["cash", "mpesa", "bank", "card"])
        .withMessage("Invalid payment method"),

    body("notes")
        .optional({ nullable: true })
        .isString()
        .withMessage("Notes must be text")
];


const saleIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid sale ID")
];


const saleListValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 }),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 }),

    query("status")
        .optional()
        .isIn(["completed", "cancelled"])
];


module.exports = {
    createSaleValidator,
    saleIdValidator,
    saleListValidator
};
