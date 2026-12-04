
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const dashboardController =
    require("../controllers/dashboardController");

const {
    salesSummaryValidator,
    dateRangeValidator
} = require("../validators/dashboardValidator");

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


// All dashboard routes require authentication
router.use(authenticateToken);


// Cashier personal dashboard
router.get(
    "/cashier-summary",
    authorizeRoles("cashier"),
    dashboardController.getCashierDashboardSummary
);


// Cashier personal sales history
router.get(
    "/my-sales",
    authorizeRoles("cashier"),
    salesSummaryValidator,
    checkValidation,
    dashboardController.getCashierSales
);


// Admin and Inventory Manager dashboard
router.get(
    "/summary",
    authorizeRoles("admin", "inventory_manager"),
    dashboardController.getDashboardSummary
);


router.get(
    "/sales-summary",
    authorizeRoles("admin", "inventory_manager"),
    salesSummaryValidator,
    checkValidation,
    dashboardController.getSalesSummary
);


router.get(
    "/top-products",
    authorizeRoles("admin", "inventory_manager"),
    dashboardController.getTopSellingProducts
);


router.get(
    "/recent-sales",
    authorizeRoles("admin", "inventory_manager"),
    dashboardController.getRecentSales
);


router.get(
    "/recent-purchases",
    authorizeRoles("admin", "inventory_manager"),
    dashboardController.getRecentPurchases
);


router.get(
    "/low-stock",
    authorizeRoles("admin", "inventory_manager"),
    dashboardController.getLowStockProducts
);


router.get(
    "/sales-report",
    authorizeRoles("admin", "inventory_manager"),
    dateRangeValidator,
    checkValidation,
    dashboardController.getSalesReport
);


module.exports = router;
