
const pool = require("../config/db");
const crypto = require("crypto");


// MANUAL STOCK ADJUSTMENT
async function adjustStock(adjustment, userId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Lock product record
        const [products] = await connection.execute(
            `SELECT
                product_id,
                product_name,
                quantity_on_hand,
                status
             FROM products
             WHERE product_id = ?
             FOR UPDATE`,
            [adjustment.product_id]
        );

        if (
            products.length === 0 ||
            products[0].status !== "active"
        ) {
            throw new Error("Product does not exist or is inactive");
        }

        const product = products[0];

        const currentStock = Number(product.quantity_on_hand);
        const quantity = Number(adjustment.quantity);

        if (
            !Number.isSafeInteger(currentStock) ||
            !Number.isSafeInteger(quantity) ||
            quantity < 1
        ) {
            throw new Error("Invalid stock quantity");
        }

        // 2. Calculate new stock
        let newStock;

        if (adjustment.direction === "IN") {
            newStock = currentStock + quantity;
        } else {
            newStock = currentStock - quantity;
        }

        if (!Number.isSafeInteger(newStock) || newStock < 0) {
            throw new Error(
                `Insufficient stock. Available quantity: ${currentStock}`
            );
        }

        // 3. Update product quantity
        await connection.execute(
            `UPDATE products
             SET quantity_on_hand = ?
             WHERE product_id = ?`,
            [newStock, adjustment.product_id]
        );

        // 4. Generate adjustment reference
        const referenceNumber =
            "ADJ-" +
            Date.now() +
            "-" +
            crypto.randomBytes(3).toString("hex").toUpperCase();

        // 5. Record stock movement
        await connection.execute(
            `INSERT INTO stock_movements
            (
                product_id,
                user_id,
                movement_type,
                direction,
                quantity,
                reference_number,
                notes
            )
            VALUES (?, ?, 'adjustment', ?, ?, ?, ?)`,
            [
                adjustment.product_id,
                userId,
                adjustment.direction,
                quantity,
                referenceNumber,
                adjustment.notes
            ]
        );

        await connection.commit();

        return {
            product_id: product.product_id,
            product_name: product.product_name,
            previous_stock: currentStock,
            adjustment_type: adjustment.direction,
            adjustment_quantity: quantity,
            new_stock: newStock,
            reference_number: referenceNumber
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}


// GET STOCK MOVEMENT HISTORY
async function getStockMovements({
    productId,
    direction,
    movementType,
    limit = 10,
    offset = 0
} = {}) {
    // Validate pagination values
    const safeLimit = Number(limit);
    const safeOffset = Number(offset);

    if (
        !Number.isSafeInteger(safeLimit) ||
        safeLimit < 1 ||
        safeLimit > 100
    ) {
        throw new Error("Invalid stock movement page limit");
    }

    if (
        !Number.isSafeInteger(safeOffset) ||
        safeOffset < 0
    ) {
        throw new Error("Invalid stock movement page offset");
    }

    let sql = `
        SELECT
            sm.movement_id,
            sm.product_id,
            p.product_name,
            p.sku,
            sm.user_id,
            u.full_name AS recorded_by,
            sm.purchase_id,
            sm.sale_id,
            sm.movement_type,
            sm.direction,
            sm.quantity,
            sm.reference_number,
            sm.notes,
            sm.movement_date
        FROM stock_movements sm
        INNER JOIN products p
            ON sm.product_id = p.product_id
        INNER JOIN users u
            ON sm.user_id = u.user_id
        WHERE 1 = 1
    `;

    const params = [];

    if (productId) {
        sql += " AND sm.product_id = ?";
        params.push(productId);
    }

    if (direction) {
        sql += " AND sm.direction = ?";
        params.push(direction);
    }

    if (movementType) {
        sql += " AND sm.movement_type = ?";
        params.push(movementType);
    }

    // Use validated integer values directly for TiDB pagination
    sql += `
        ORDER BY sm.movement_date DESC, sm.movement_id DESC
        LIMIT ${safeLimit} OFFSET ${safeOffset}
    `;

    const [rows] = await pool.execute(sql, params);

    return rows;
}


// COUNT STOCK MOVEMENTS
async function countStockMovements({
    productId,
    direction,
    movementType
}) {
    let sql = `
        SELECT COUNT(*) AS total
        FROM stock_movements
        WHERE 1 = 1
    `;

    const params = [];

    if (productId) {
        sql += " AND product_id = ?";
        params.push(productId);
    }

    if (direction) {
        sql += " AND direction = ?";
        params.push(direction);
    }

    if (movementType) {
        sql += " AND movement_type = ?";
        params.push(movementType);
    }

    const [rows] = await pool.execute(sql, params);

    return Number(rows[0].total);
}


// GET LOW-STOCK PRODUCTS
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


module.exports = {
    adjustStock,
    getStockMovements,
    countStockMovements,
    getLowStockProducts
};
