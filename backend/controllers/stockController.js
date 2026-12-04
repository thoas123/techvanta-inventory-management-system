
const stockModel = require("../models/stockModel");
const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record stock adjustment activity without interrupting the operation
async function logStockActivity(req, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action: "STOCK_ADJUSTED",
            entity_type: "stock_adjustment",
            entity_id: req.body.product_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Stock activity logging failed:", error);
    }
}

// MANUAL STOCK ADJUSTMENT
async function adjustStock(req, res, next) {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const result = await stockModel.adjustStock(
            req.body,
            req.user.user_id
        );

        // Log only after the stock adjustment succeeds
        await logStockActivity(
            req,
            `Manually adjusted product ID ${req.body.product_id}: ${req.body.direction} ${req.body.quantity} units. Notes: ${req.body.notes}`
        );

        res.status(200).json({
            success: true,
            message: "Stock adjusted successfully",
            data: result
        });

    } catch (error) {
        if (
            error.message.includes("Product") ||
            error.message.includes("stock") ||
            error.message.includes("quantity") ||
            error.message.includes("Insufficient")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

// GET STOCK MOVEMENT HISTORY
async function getStockMovements(req, res, next) {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const filters = {
            productId: req.query.product_id || "",
            direction: req.query.direction || "",
            movementType: req.query.movement_type || "",
            limit,
            offset
        };

        const movements = await stockModel.getStockMovements(
            filters
        );

        const total = await stockModel.countStockMovements(
            filters
        );

        res.status(200).json({
            success: true,
            data: movements,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        next(error);
    }
}

// GET LOW-STOCK PRODUCTS
async function getLowStockProducts(req, res, next) {
    try {
        const products = await stockModel.getLowStockProducts();

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    adjustStock,
    getStockMovements,
    getLowStockProducts
};
