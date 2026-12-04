
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const saleController = require("../controllers/saleController");

const {
    createSaleValidator,
    saleIdValidator,
    saleListValidator
} = require("../validators/saleValidator");

const { validationResult } = require("express-validator");


// Validate request data
function checkValidation(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    next();
}


// Require authentication for all sales routes
router.use(authenticateToken);


// Create sales: all three roles
router.post(
    "/",
    authorizeRoles("admin", "inventory_manager", "cashier"),
    createSaleValidator,
    checkValidation,
    saleController.createSale
);


// View sales: all three roles
// The controller restricts cashiers to their own sales.
router.get(
    "/",
    authorizeRoles("admin", "inventory_manager", "cashier"),
    saleListValidator,
    checkValidation,
    saleController.getSales
);


// View sale details and receipts
// The controller restricts cashiers to their own receipts.
router.get(
    "/:id",
    authorizeRoles("admin", "inventory_manager", "cashier"),
    saleIdValidator,
    checkValidation,
    saleController.getSale
);


// Cancel sale: administrators only
router.patch(
    "/:id/cancel",
    authorizeRoles("admin"),
    saleIdValidator,
    checkValidation,
    saleController.cancelSale
);


module.exports = router;
