
const saleModel = require("../models/saleModel");
const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record sale activity without interrupting the main operation
async function logSaleActivity(req, action, sale, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "sale",
            entity_id: sale.sale_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Sale activity logging failed:", error);
    }
}

// CREATE SALE
async function createSale(req, res, next) {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const sale = await saleModel.createSale(
            req.body,
            req.user.user_id
        );

        // Log only after the sale transaction succeeds
        await logSaleActivity(
            req,
            "SALE_CREATED",
            sale,
            `Completed sale ${sale.receipt_number} with total amount ${sale.total_amount}`
        );

        return res.status(201).json({
            success: true,
            message: "Sale completed successfully",
            data: sale
        });

    } catch (error) {
        if (
            error.message.includes("Product") ||
            error.message.includes("stock") ||
            error.message.includes("quantity") ||
            error.message.includes("sale") ||
            error.message.includes("A product")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

// GET SALES
async function getSales(req, res, next) {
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
        const status = req.query.status || "";

        // Cashiers can only retrieve their own transactions.
        // Managers and administrators can retrieve all transactions.
        const cashierId =
            req.user.role === "cashier"
                ? req.user.user_id
                : null;

        const sales = await saleModel.getAllSales({
            status,
            limit,
            offset,
            userId: cashierId
        });

        const total = await saleModel.countSales(
            status,
            cashierId
        );

        return res.status(200).json({
            success: true,
            data: sales,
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

// GET ONE SALE / RECEIPT
async function getSale(req, res, next) {
    try {
        // Cashiers can only access receipts belonging to them.
        const cashierId =
            req.user.role === "cashier"
                ? req.user.user_id
                : null;

        const sale = await saleModel.getSaleById(
            req.params.id,
            cashierId
        );

        if (!sale) {
            return res.status(404).json({
                success: false,
                message: "Sale not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: sale
        });

    } catch (error) {
        next(error);
    }
}

// CANCEL SALE
async function cancelSale(req, res, next) {
    try {
        // Only administrators can cancel completed sales.
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only administrators can cancel sales."
            });
        }

        // Retrieve sale details before cancellation
        const sale = await saleModel.getSaleById(req.params.id);

        if (!sale) {
            return res.status(404).json({
                success: false,
                message: "Sale not found"
            });
        }

        // Cancel sale and restore stock
        await saleModel.cancelSale(
            req.params.id,
            req.user.user_id
        );

        // Log only after cancellation transaction succeeds
        await logSaleActivity(
            req,
            "SALE_CANCELLED",
            sale,
            `Cancelled sale ${sale.receipt_number}. Stock was restored.`
        );

        return res.status(200).json({
            success: true,
            message: "Sale cancelled and stock restored successfully"
        });

    } catch (error) {
        if (
            error.message.includes("Sale") ||
            error.message.includes("sale")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

module.exports = {
    createSale,
    getSales,
    getSale,
    cancelSale
};
