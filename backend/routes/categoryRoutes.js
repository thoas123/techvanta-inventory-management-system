
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const categoryController =
    require("../controllers/categoryController");

const {
    createCategoryValidator,
    updateCategoryValidator,
    categoryIdValidator,
    searchCategoryValidator
} = require("../validators/categoryValidator");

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


// All category routes require authentication
router.use(authenticateToken);


// VIEW ALL CATEGORIES
router.get(
    "/",
    searchCategoryValidator,
    checkValidation,
    categoryController.getCategories
);


// VIEW ONE CATEGORY
router.get(
    "/:id",
    categoryIdValidator,
    checkValidation,
    categoryController.getCategory
);


// CREATE CATEGORY
router.post(
    "/",
    authorizeRoles("admin", "inventory_manager"),
    createCategoryValidator,
    checkValidation,
    categoryController.createCategory
);


// UPDATE CATEGORY
router.put(
    "/:id",
    authorizeRoles("admin", "inventory_manager"),
    updateCategoryValidator,
    checkValidation,
    categoryController.updateCategory
);


// DELETE CATEGORY
router.delete(
    "/:id",
    authorizeRoles("admin"),
    categoryIdValidator,
    checkValidation,
    categoryController.deleteCategory
);


module.exports = router;
