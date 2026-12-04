
const pool = require("../config/db");

// CREATE CATEGORY
async function createCategory(category) {
    const { category_name, description } = category;

    const [result] = await pool.execute(
        `INSERT INTO categories
        (category_name, description)
        VALUES (?, ?)`,
        [category_name, description || null]
    );

    return result.insertId;
}


// GET ALL CATEGORIES
async function getAllCategories(search = "") {
    const [rows] = await pool.execute(
        `SELECT
            c.category_id,
            c.category_name,
            c.description,
            c.created_at,
            COUNT(p.product_id) AS total_products
         FROM categories c
         LEFT JOIN products p
            ON c.category_id = p.category_id
         WHERE c.category_name LIKE ?
         GROUP BY
            c.category_id,
            c.category_name,
            c.description,
            c.created_at
         ORDER BY c.category_name ASC`,
        [`%${search}%`]
    );

    return rows;
}


// GET CATEGORY BY ID
async function getCategoryById(categoryId) {
    const [rows] = await pool.execute(
        `SELECT
            c.category_id,
            c.category_name,
            c.description,
            c.created_at,
            COUNT(p.product_id) AS total_products
         FROM categories c
         LEFT JOIN products p
            ON c.category_id = p.category_id
         WHERE c.category_id = ?
         GROUP BY
            c.category_id,
            c.category_name,
            c.description,
            c.created_at`,
        [categoryId]
    );

    return rows[0] || null;
}


// UPDATE CATEGORY
async function updateCategory(categoryId, category) {
    const { category_name, description } = category;

    const [result] = await pool.execute(
        `UPDATE categories
         SET
            category_name = ?,
            description = ?
         WHERE category_id = ?`,
        [
            category_name,
            description || null,
            categoryId
        ]
    );

    return result.affectedRows;
}


// CHECK WHETHER CATEGORY HAS PRODUCTS
async function categoryHasProducts(categoryId) {
    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
         FROM products
         WHERE category_id = ?`,
        [categoryId]
    );

    return Number(rows[0].total) > 0;
}


// DELETE CATEGORY
async function deleteCategory(categoryId) {
    const [result] = await pool.execute(
        `DELETE FROM categories
         WHERE category_id = ?`,
        [categoryId]
    );

    return result.affectedRows;
}


module.exports = {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    categoryHasProducts,
    deleteCategory
};
