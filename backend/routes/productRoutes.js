
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const productController =
    require("../controllers/productController");

const {
    createProductValidator,
    updateProductValidator,
    productIdValidator,
    listProductsValidator
} = require("../validators/productValidator");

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

// All product routes require authentication
router.use(authenticateToken);

// Low-stock products
router.get(
    "/low-stock",
    authorizeRoles("admin", "inventory_manager"),
    productController.getLowStockProducts
);

// View products
router.get(
    "/",
    listProductsValidator,
    checkValidation,
    productController.getProducts
);

// View one product
router.get(
    "/:id",
    productIdValidator,
    checkValidation,
    productController.getProduct
);

// Create product
router.post(
    "/",
    authorizeRoles("admin", "inventory_manager"),
    createProductValidator,
    checkValidation,
    productController.createProduct
);

// Update product
router.put(
    "/:id",
    authorizeRoles("admin", "inventory_manager"),
    updateProductValidator,
    checkValidation,
    productController.updateProduct
);

// Archive product
router.patch(
    "/:id/archive",
    authorizeRoles("admin", "inventory_manager"),
    productIdValidator,
    checkValidation,
    productController.archiveProduct
);

module.exports = router;
