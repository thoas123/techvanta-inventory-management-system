
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const supplierController =
    require("../controllers/supplierController");

const {
    createSupplierValidator,
    updateSupplierValidator,
    supplierIdValidator,
    supplierStatusValidator,
    supplierSearchValidator
} = require("../validators/supplierValidator");

const { validationResult } = require("express-validator");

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

// All supplier routes require authentication
router.use(authenticateToken);

// All supplier management routes are restricted
router.use(authorizeRoles("admin", "inventory_manager"));

// GET ALL SUPPLIERS
router.get(
    "/",
    supplierSearchValidator,
    checkValidation,
    supplierController.getSuppliers
);

// GET SUPPLIER PURCHASE HISTORY
router.get(
    "/:id/purchases",
    supplierIdValidator,
    checkValidation,
    supplierController.getSupplierPurchases
);

// GET ONE SUPPLIER
router.get(
    "/:id",
    supplierIdValidator,
    checkValidation,
    supplierController.getSupplier
);

// CREATE SUPPLIER
router.post(
    "/",
    createSupplierValidator,
    checkValidation,
    supplierController.createSupplier
);

// UPDATE SUPPLIER
router.put(
    "/:id",
    updateSupplierValidator,
    checkValidation,
    supplierController.updateSupplier
);

// CHANGE SUPPLIER STATUS
router.patch(
    "/:id/status",
    supplierStatusValidator,
    checkValidation,
    supplierController.updateSupplierStatus
);

module.exports = router;