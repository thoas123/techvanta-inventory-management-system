
const { body, param, query } = require("express-validator");

const createSupplierValidator = [
    body("supplier_name")
        .trim()
        .notEmpty()
        .withMessage("Supplier name is required")
        .isLength({ max: 150 })
        .withMessage("Supplier name cannot exceed 150 characters"),

    body("contact_person")
        .optional({ nullable: true })
        .trim()
        .isLength({ max: 100 }),

    body("phone")
        .optional({ nullable: true })
        .trim()
        .isLength({ max: 20 }),

    body("email")
        .optional({ nullable: true })
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address"),

    body("address")
        .optional({ nullable: true })
        .isString()
];


const updateSupplierValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid supplier ID"),

    body("supplier_name")
        .trim()
        .notEmpty()
        .isLength({ max: 150 }),

    body("contact_person")
        .optional({ nullable: true })
        .trim()
        .isLength({ max: 100 }),

    body("phone")
        .optional({ nullable: true })
        .trim()
        .isLength({ max: 20 }),

    body("email")
        .optional({ nullable: true })
        .trim()
        .isEmail(),

    body("address")
        .optional({ nullable: true })
        .isString()
];


const supplierIdValidator = [
    param("id")
        .isInt({ min: 1 })
        .withMessage("Invalid supplier ID")
];


const supplierStatusValidator = [
    param("id")
        .isInt({ min: 1 }),

    body("status")
        .isIn(["active", "inactive"])
        .withMessage("Status must be active or inactive")
];


const supplierSearchValidator = [
    query("search")
        .optional()
        .isString()
        .isLength({ max: 100 }),

    query("status")
        .optional()
        .isIn(["active", "inactive"])
];


module.exports = {
    createSupplierValidator,
    updateSupplierValidator,
    supplierIdValidator,
    supplierStatusValidator,
    supplierSearchValidator
};
