
const purchaseModel = require("../models/purchaseModel");

const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record purchase activity without interrupting the main operation
async function logPurchaseActivity(req, action, purchase, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "purchase",
            entity_id: purchase.purchase_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Purchase activity logging failed:", error);
    }
}

function validateRequest(req, res) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        res.status(400).json({
            success: false,
            errors: errors.array()
        });

        return false;
    }

    return true;
}

// CREATE PURCHASE
async function createPurchase(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const purchase = await purchaseModel.createPurchase(
            req.body,
            req.user.user_id
        );

        // Log only after the purchase transaction succeeds
        await logPurchaseActivity(
            req,
            "PURCHASE_CREATED",
            purchase,
            `Created purchase ${purchase.purchase_number} with total amount ${purchase.total_amount}`
        );

        res.status(201).json({
            success: true,
            message: "Purchase completed successfully",
            data: purchase
        });

    } catch (error) {
        if (
            error.message.includes("Supplier") ||
            error.message.includes("Product") ||
            error.message.includes("purchase") ||
            error.message.includes("stock")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
}

// GET ALL PURCHASES
async function getPurchases(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const status = req.query.status || "";

        const purchases = await purchaseModel.getAllPurchases({
            status,
            limit,
            offset
        });

        const total = await purchaseModel.countPurchases(status);

        res.status(200).json({
            success: true,
            data: purchases,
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

// GET ONE PURCHASE
async function getPurchase(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const purchase = await purchaseModel.getPurchaseById(
            req.params.id
        );

        if (!purchase) {
            return res.status(404).json({
                success: false,
                message: "Purchase not found"
            });
        }

        res.status(200).json({
            success: true,
            data: purchase
        });

    } catch (error) {
        next(error);
    }
}

// CANCEL PURCHASE
async function cancelPurchase(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        // Retrieve purchase details before cancellation
        const purchase = await purchaseModel.getPurchaseById(
            req.params.id
        );

        if (!purchase) {
            return res.status(404).json({
                success: false,
                message: "Purchase not found"
            });
        }

        // Cancel purchase and reverse stock
        await purchaseModel.cancelPurchase(
            req.params.id,
            req.user.user_id
        );

        // Log only after cancellation transaction succeeds
        await logPurchaseActivity(
            req,
            "PURCHASE_CANCELLED",
            purchase,
            `Cancelled purchase ${purchase.purchase_number}. Stock was reversed.`
        );

        res.status(200).json({
            success: true,
            message: "Purchase cancelled and stock reversed successfully"
        });

    } catch (error) {
        if (
            error.message.includes("Purchase") ||
            error.message.includes("purchase") ||
            error.message.includes("Product") ||
            error.message.includes("stock")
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
    createPurchase,
    getPurchases,
    getPurchase,
    cancelPurchase
};
