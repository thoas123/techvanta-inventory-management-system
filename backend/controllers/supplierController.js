
const supplierModel = require("../models/supplierModel");

const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record supplier activity without interrupting the main operation
async function logSupplierActivity(req, action, supplier, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "supplier",
            entity_id: supplier.supplier_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Supplier activity logging failed:", error);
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

// CREATE SUPPLIER
async function createSupplier(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const supplierId = await supplierModel.createSupplier(
            req.body
        );

        const supplier = await supplierModel.getSupplierById(
            supplierId
        );

        await logSupplierActivity(
            req,
            "SUPPLIER_CREATED",
            supplier,
            `Created supplier: ${supplier.supplier_name}`
        );

        res.status(201).json({
            success: true,
            message: "Supplier created successfully",
            data: supplier
        });

    } catch (error) {
        next(error);
    }
}

// GET ALL SUPPLIERS
async function getSuppliers(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const search = req.query.search || "";
        const status = req.query.status || "";

        const suppliers = await supplierModel.getAllSuppliers(
            search,
            status
        );

        res.status(200).json({
            success: true,
            count: suppliers.length,
            data: suppliers
        });

    } catch (error) {
        next(error);
    }
}

// GET ONE SUPPLIER
async function getSupplier(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const supplier = await supplierModel.getSupplierById(
            req.params.id
        );

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found"
            });
        }

        res.status(200).json({
            success: true,
            data: supplier
        });

    } catch (error) {
        next(error);
    }
}

// UPDATE SUPPLIER
async function updateSupplier(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const existingSupplier =
            await supplierModel.getSupplierById(req.params.id);

        if (!existingSupplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found"
            });
        }

        await supplierModel.updateSupplier(
            req.params.id,
            req.body
        );

        const updatedSupplier =
            await supplierModel.getSupplierById(req.params.id);

        await logSupplierActivity(
            req,
            "SUPPLIER_UPDATED",
            updatedSupplier,
            `Updated supplier: ${updatedSupplier.supplier_name}`
        );

        res.status(200).json({
            success: true,
            message: "Supplier updated successfully",
            data: updatedSupplier
        });

    } catch (error) {
        next(error);
    }
}

// CHANGE SUPPLIER STATUS
async function updateSupplierStatus(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const supplier = await supplierModel.getSupplierById(
            req.params.id
        );

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found"
            });
        }

        await supplierModel.updateSupplierStatus(
            req.params.id,
            req.body.status
        );

        await logSupplierActivity(
            req,
            "SUPPLIER_STATUS_CHANGED",
            supplier,
            `Changed supplier ${supplier.supplier_name} status from ${supplier.status} to ${req.body.status}`
        );

        res.status(200).json({
            success: true,
            message: "Supplier status updated successfully"
        });

    } catch (error) {
        next(error);
    }
}

// SUPPLIER PURCHASE HISTORY
async function getSupplierPurchases(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const supplier = await supplierModel.getSupplierById(
            req.params.id
        );

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found"
            });
        }

        const purchases = await supplierModel.getSupplierPurchases(
            req.params.id
        );

        res.status(200).json({
            success: true,
            supplier: {
                supplier_id: supplier.supplier_id,
                supplier_name: supplier.supplier_name
            },
            count: purchases.length,
            data: purchases
        });

    } catch (error) {
        next(error);
    }
}

module.exports = {
    createSupplier,
    getSuppliers,
    getSupplier,
    updateSupplier,
    updateSupplierStatus,
    getSupplierPurchases
};
