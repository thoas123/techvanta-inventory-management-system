
const categoryModel = require("../models/categoryModel");

const { validationResult } = require("express-validator");
const { createActivityLog } = require("../models/activityLogModel");

// Record category activity without interrupting the main operation
async function logCategoryActivity(req, action, category, details) {
    try {
        await createActivityLog({
            user_id: req.user.user_id,
            action,
            entity_type: "category",
            entity_id: category.category_id,
            details,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Category activity logging failed:", error);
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

// CREATE CATEGORY
async function createCategory(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const categoryId = await categoryModel.createCategory(
            req.body
        );

        const category = await categoryModel.getCategoryById(
            categoryId
        );

        await logCategoryActivity(
            req,
            "CATEGORY_CREATED",
            category,
            `Created category: ${category.category_name}`
        );

        res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: category
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Category already exists"
            });
        }

        next(error);
    }
}

// GET ALL CATEGORIES
async function getCategories(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const search = req.query.search || "";

        const categories = await categoryModel.getAllCategories(
            search
        );

        res.status(200).json({
            success: true,
            count: categories.length,
            data: categories
        });

    } catch (error) {
        next(error);
    }
}

// GET CATEGORY BY ID
async function getCategory(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const category = await categoryModel.getCategoryById(
            req.params.id
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        res.status(200).json({
            success: true,
            data: category
        });

    } catch (error) {
        next(error);
    }
}

// UPDATE CATEGORY
async function updateCategory(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const existingCategory =
            await categoryModel.getCategoryById(req.params.id);

        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        await categoryModel.updateCategory(
            req.params.id,
            req.body
        );

        const updatedCategory =
            await categoryModel.getCategoryById(req.params.id);

        await logCategoryActivity(
            req,
            "CATEGORY_UPDATED",
            updatedCategory,
            `Updated category: ${updatedCategory.category_name}`
        );

        res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: updatedCategory
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Category name already exists"
            });
        }

        next(error);
    }
}

// DELETE CATEGORY
async function deleteCategory(req, res, next) {
    try {
        if (!validateRequest(req, res)) return;

        const category = await categoryModel.getCategoryById(
            req.params.id
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        const hasProducts =
            await categoryModel.categoryHasProducts(req.params.id);

        if (hasProducts) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete a category containing products"
            });
        }

        await categoryModel.deleteCategory(req.params.id);

        await logCategoryActivity(
            req,
            "CATEGORY_DELETED",
            category,
            `Deleted category: ${category.category_name}`
        );

        res.status(200).json({
            success: true,
            message: "Category deleted successfully"
        });

    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Category is referenced by other records"
            });
        }

        next(error);
    }
}

module.exports = {
    createCategory,
    getCategories,
    getCategory,
    updateCategory,
    deleteCategory
};
