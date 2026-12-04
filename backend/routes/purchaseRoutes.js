
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const purchaseController =
    require("../controllers/purchaseController");

const {
    createPurchaseValidator,
    purchaseIdValidator,
    purchaseListValidator
} = require("../validators/purchaseValidator");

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


// All purchase routes require authentication
router.use(authenticateToken);


// Only administrators and inventory managers
router.use(
    authorizeRoles("admin", "inventory_manager")
);


// CREATE PURCHASE
router.post(
    "/",
    createPurchaseValidator,
    checkValidation,
    purchaseController.createPurchase
);


// GET ALL PURCHASES
router.get(
    "/",
    purchaseListValidator,
    checkValidation,
    purchaseController.getPurchases
);


// GET ONE PURCHASE
router.get(
    "/:id",
    purchaseIdValidator,
    checkValidation,
    purchaseController.getPurchase
);


// CANCEL PURCHASE
router.patch(
    "/:id/cancel",
    purchaseIdValidator,
    checkValidation,
    purchaseController.cancelPurchase
);


module.exports = router;
