
const productModel = require("../models/productModel");

const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record activity without interrupting the main operation
async function logProductActivity(req, action, product, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "product",
            entity_id: product.product_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Product activity logging failed:", error);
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

// CREATE PRODUCT
async function createProduct(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const product = {
            ...req.body,
            quantity_on_hand: 0
        };

        const productId = await productModel.createProduct(product);

        const createdProduct =
            await productModel.getProductById(productId);

        await logProductActivity(
            req,
            "PRODUCT_CREATED",
            createdProduct,
            `Created product: ${createdProduct.product_name} (SKU: ${createdProduct.sku})`
        );

        res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: createdProduct
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "SKU already exists"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                success: false,
                message: "Selected category does not exist"
            });
        }

        next(error);
    }
}

// GET ALL PRODUCTS
async function getProducts(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const offset = (page - 1) * limit;

        const filters = {
            search: req.query.search || "",
            category_id: req.query.category_id || "",
            status: req.query.status || "active"
        };

        const products = await productModel.getAllProducts({
            ...filters,
            limit,
            offset
        });

        const total = await productModel.countProducts(filters);

        res.status(200).json({
            success: true,
            data: products,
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

// GET SINGLE PRODUCT
async function getProduct(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const product = await productModel.getProductById(
            req.params.id
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            data: product
        });

    } catch (error) {
        next(error);
    }
}

// UPDATE PRODUCT
async function updateProduct(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const existingProduct =
            await productModel.getProductById(req.params.id);

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const affectedRows = await productModel.updateProduct(
            req.params.id,
            req.body
        );

        const updatedProduct =
            await productModel.getProductById(req.params.id);

        if (affectedRows > 0) {
            await logProductActivity(
                req,
                "PRODUCT_UPDATED",
                updatedProduct,
                `Updated product: ${updatedProduct.product_name} (SKU: ${updatedProduct.sku})`
            );
        }

        res.status(200).json({
            success: true,
            message: affectedRows
                ? "Product updated successfully"
                : "No product changes detected",
            data: updatedProduct
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "SKU already exists"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                success: false,
                message: "Selected category does not exist"
            });
        }

        next(error);
    }
}

// ARCHIVE PRODUCT
async function archiveProduct(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const product = await productModel.getProductById(
            req.params.id
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        await productModel.archiveProduct(req.params.id);

        await logProductActivity(
            req,
            "PRODUCT_ARCHIVED",
            product,
            `Archived product: ${product.product_name} (SKU: ${product.sku})`
        );

        res.status(200).json({
            success: true,
            message: "Product archived successfully"
        });

    } catch (error) {
        next(error);
    }
}

// LOW STOCK PRODUCTS
async function getLowStockProducts(req, res, next) {
    try {
        const products = await productModel.getLowStockProducts();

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
    createProduct,
    getProducts,
    getProduct,
    updateProduct,
    archiveProduct,
    getLowStockProducts
};
