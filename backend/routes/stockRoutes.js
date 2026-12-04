
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const stockController = require("../controllers/stockController");

const {
    stockAdjustmentValidator,
    stockMovementValidator
} = require("../validators/stockValidator");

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


// All stock routes require authentication
router.use(authenticateToken);


// Only administrators and inventory managers
router.use(
    authorizeRoles("admin", "inventory_manager")
);


// MANUAL STOCK ADJUSTMENT
router.post(
    "/adjustments",
    stockAdjustmentValidator,
    checkValidation,
    stockController.adjustStock
);


// LOW-STOCK PRODUCTS
router.get(
    "/low-stock",
    stockController.getLowStockProducts
);


// STOCK MOVEMENT HISTORY
router.get(
    "/movements",
    stockMovementValidator,
    checkValidation,
    stockController.getStockMovements
);


module.exports = router;
