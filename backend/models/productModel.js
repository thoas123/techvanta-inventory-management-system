
const pool = require("../config/db");

// CREATE PRODUCT
async function createProduct(product) {
    const {
        category_id,
        sku,
        product_name,
        cost_price,
        selling_price,
        quantity_on_hand,
        reorder_level
    } = product;

    const [result] = await pool.execute(
        `INSERT INTO products (
            category_id,
            sku,
            product_name,
            cost_price,
            selling_price,
            quantity_on_hand,
            reorder_level
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            category_id,
            sku,
            product_name,
            cost_price,
            selling_price,
            quantity_on_hand ?? 0,
            reorder_level ?? 5
        ]
    );

    return result.insertId;
}


// GET ALL PRODUCTS
async function getAllProducts(filters = {}) {
    const {
        search = "",
        category_id = "",
        status = "",
        limit = 10,
        offset = 0
    } = filters;

    // Validate pagination values
    const safeLimit = Math.max(
        1,
        Math.min(100, Number.parseInt(limit, 10) || 10)
    );

    const safeOffset = Math.max(
        0,
        Number.parseInt(offset, 10) || 0
    );

    let sql = `
        SELECT
            p.product_id,
            p.category_id,
            c.category_name,
            p.sku,
            p.product_name,
            p.cost_price,
            p.selling_price,
            p.quantity_on_hand,
            p.reorder_level,
            p.status,
            p.created_at,
            p.updated_at
        FROM products p
        INNER JOIN categories c
            ON p.category_id = c.category_id
        WHERE 1 = 1
    `;

    const params = [];

    if (search) {
        sql += `
            AND (
                p.product_name LIKE ?
                OR p.sku LIKE ?
            )
        `;

        params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
        sql += " AND p.category_id = ?";
        params.push(category_id);
    }

    if (status) {
        sql += " AND p.status = ?";
        params.push(status);
    }

    // Apply validated numeric pagination values
    sql += ` ORDER BY p.created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`;

    const [rows] = await pool.execute(sql, params);

    return rows;
}


// COUNT PRODUCTS
async function countProducts(filters = {}) {
    const {
        search = "",
        category_id = "",
        status = ""
    } = filters;

    let sql = `
        SELECT COUNT(*) AS total
        FROM products p
        WHERE 1 = 1
    `;

    const params = [];

    if (search) {
        sql += `
            AND (
                p.product_name LIKE ?
                OR p.sku LIKE ?
            )
        `;

        params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
        sql += " AND p.category_id = ?";
        params.push(category_id);
    }

    if (status) {
        sql += " AND p.status = ?";
        params.push(status);
    }

    const [rows] = await pool.execute(sql, params);

    return Number(rows[0].total);
}


// GET PRODUCT BY ID
async function getProductById(productId) {
    const [rows] = await pool.execute(
        `SELECT
            p.*,
            c.category_name
         FROM products p
         INNER JOIN categories c
            ON p.category_id = c.category_id
         WHERE p.product_id = ?`,
        [productId]
    );

    return rows[0] || null;
}


// UPDATE PRODUCT
async function updateProduct(productId, product) {
    const {
        category_id,
        sku,
        product_name,
        description = null,
        cost_price,
        selling_price,
        reorder_level,
        status
    } = product;

    const [result] = await pool.execute(
        `UPDATE products
         SET
            category_id = ?,
            sku = ?,
            product_name = ?,
            description = ?,
            cost_price = ?,
            selling_price = ?,
            reorder_level = ?,
            status = ?,
            updated_at = CURRENT_TIMESTAMP
         WHERE product_id = ?`,
        [
            category_id,
            sku,
            product_name,
            description,
            cost_price,
            selling_price,
            reorder_level,
            status,
            productId
        ]
    );

    return result.affectedRows;
}


// ARCHIVE PRODUCT
async function archiveProduct(productId) {
    const [result] = await pool.execute(
        `UPDATE products
         SET
            status = 'inactive',
            updated_at = CURRENT_TIMESTAMP
         WHERE product_id = ?`,
        [productId]
    );

    return result.affectedRows;
}


// LOW STOCK PRODUCTS
async function getLowStockProducts() {
    const [rows] = await pool.execute(
        `SELECT
            product_id,
            sku,
            product_name,
            quantity_on_hand,
            reorder_level
         FROM products
         WHERE status = 'active'
         AND quantity_on_hand <= reorder_level
         ORDER BY quantity_on_hand ASC`
    );

    return rows;
}


// EXPORT FUNCTIONS
module.exports = {
    createProduct,
    getAllProducts,
    countProducts,
    getProductById,
    updateProduct,
    archiveProduct,
    getLowStockProducts
};
