
const pool = require("../config/db");

// CREATE PURCHASE
async function createPurchase(purchase, userId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Lock and validate supplier
        const [suppliers] = await connection.execute(
            `SELECT supplier_id
             FROM suppliers
             WHERE supplier_id = ?
             AND status = 'active'
             FOR UPDATE`,
            [purchase.supplier_id]
        );

        if (suppliers.length === 0) {
            throw new Error("Supplier does not exist or is inactive");
        }

        let totalAmount = 0;
        const purchaseItems = [];

        // 2. Validate products and calculate totals
        for (const item of purchase.items) {
            const [products] = await connection.execute(
                `SELECT product_id, product_name, status
                 FROM products
                 WHERE product_id = ?
                 FOR UPDATE`,
                [item.product_id]
            );

            if (
                products.length === 0 ||
                products[0].status !== "active"
            ) {
                throw new Error(
                    `Product ${item.product_id} does not exist or is inactive`
                );
            }

            const quantity = Number(item.quantity);
            const unitCost = Number(item.unit_cost);

            if (
                !Number.isSafeInteger(quantity) ||
                quantity < 1 ||
                !Number.isFinite(unitCost) ||
                unitCost < 0 ||
                !Number.isFinite(unitCost * quantity)
            ) {
                throw new Error("Invalid purchase quantity or unit cost");
            }

            const subtotal = Number(
                (quantity * unitCost).toFixed(2)
            );

            totalAmount = Number(
                (totalAmount + subtotal).toFixed(2)
            );

            purchaseItems.push({
                product_id: item.product_id,
                quantity,
                unit_cost: unitCost.toFixed(2),
                subtotal: subtotal.toFixed(2)
            });
        }

        // 3. Generate purchase number
        const purchaseNumber =
            `PUR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        // 4. Create purchase record
        const [purchaseResult] = await connection.execute(
            `INSERT INTO purchases
            (
                purchase_number,
                supplier_id,
                user_id,
                total_amount,
                status,
                notes
            )
            VALUES (?, ?, ?, ?, 'completed', ?)`,
            [
                purchaseNumber,
                purchase.supplier_id,
                userId,
                totalAmount.toFixed(2),
                purchase.notes || null
            ]
        );

        const purchaseId = purchaseResult.insertId;

        // 5. Insert purchase items
        for (const item of purchaseItems) {
            await connection.execute(
                `INSERT INTO purchase_items
                (
                    purchase_id,
                    product_id,
                    quantity,
                    unit_cost,
                    subtotal
                )
                VALUES (?, ?, ?, ?, ?)`,
                [
                    purchaseId,
                    item.product_id,
                    item.quantity,
                    item.unit_cost,
                    item.subtotal
                ]
            );

            // 6. Increase product stock
            await connection.execute(
                `UPDATE products
                 SET quantity_on_hand = quantity_on_hand + ?
                 WHERE product_id = ?`,
                [item.quantity, item.product_id]
            );

            // 7. Record stock movement
            await connection.execute(
                `INSERT INTO stock_movements
                (
                    product_id,
                    user_id,
                    purchase_id,
                    movement_type,
                    direction,
                    quantity,
                    reference_number,
                    notes
                )
                VALUES (?, ?, ?, 'purchase', 'IN', ?, ?, ?)`,
                [
                    item.product_id,
                    userId,
                    purchaseId,
                    item.quantity,
                    purchaseNumber,
                    "Stock received from supplier"
                ]
            );
        }

        await connection.commit();

        return {
            purchase_id: purchaseId,
            purchase_number: purchaseNumber,
            total_amount: totalAmount.toFixed(2),
            items: purchaseItems
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}


// GET PURCHASE BY ID
async function getPurchaseById(purchaseId) {
    const [purchases] = await pool.execute(
        `SELECT
            p.*,
            s.supplier_name,
            u.full_name AS recorded_by
         FROM purchases p
         INNER JOIN suppliers s
            ON p.supplier_id = s.supplier_id
         INNER JOIN users u
            ON p.user_id = u.user_id
         WHERE p.purchase_id = ?`,
        [purchaseId]
    );

    if (purchases.length === 0) {
        return null;
    }

    const [items] = await pool.execute(
        `SELECT
            pi.purchase_item_id,
            pi.product_id,
            pr.product_name,
            pr.sku,
            pi.quantity,
            pi.unit_cost,
            pi.subtotal
         FROM purchase_items pi
         INNER JOIN products pr
            ON pi.product_id = pr.product_id
         WHERE pi.purchase_id = ?`,
        [purchaseId]
    );

    return {
        ...purchases[0],
        items
    };
}


// GET ALL PURCHASES
async function getAllPurchases({
    status,
    limit = 10,
    offset = 0
} = {}) {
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
            p.purchase_id,
            p.purchase_number,
            p.purchase_date,
            p.total_amount,
            p.status,
            s.supplier_name,
            u.full_name AS recorded_by
        FROM purchases p
        INNER JOIN suppliers s
            ON p.supplier_id = s.supplier_id
        INNER JOIN users u
            ON p.user_id = u.user_id
        WHERE 1 = 1
    `;

    const params = [];

    if (status) {
        sql += " AND p.status = ?";
        params.push(status);
    }

    // Use validated integer values directly for TiDB pagination
    sql += ` ORDER BY p.purchase_date DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`;

    const [rows] = await pool.execute(sql, params);

    return rows;
}


// COUNT PURCHASES
async function countPurchases(status) {
    let sql = "SELECT COUNT(*) AS total FROM purchases";

    const params = [];

    if (status) {
        sql += " WHERE status = ?";
        params.push(status);
    }

    const [rows] = await pool.execute(sql, params);

    return Number(rows[0].total);
}


// CANCEL PURCHASE
async function cancelPurchase(purchaseId, userId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Lock purchase
        const [purchases] = await connection.execute(
            `SELECT purchase_id, purchase_number, status
             FROM purchases
             WHERE purchase_id = ?
             FOR UPDATE`,
            [purchaseId]
        );

        if (purchases.length === 0) {
            throw new Error("Purchase not found");
        }

        const purchase = purchases[0];

        if (purchase.status !== "completed") {
            throw new Error(
                "Only completed purchases can be cancelled"
            );
        }

        // Lock and retrieve purchase items
        const [items] = await connection.execute(
            `SELECT product_id, quantity
             FROM purchase_items
             WHERE purchase_id = ?
             ORDER BY product_id
             FOR UPDATE`,
            [purchaseId]
        );

        // Check every product before reversing stock
        for (const item of items) {
            const [products] = await connection.execute(
                `SELECT quantity_on_hand
                 FROM products
                 WHERE product_id = ?
                 FOR UPDATE`,
                [item.product_id]
            );

            if (products.length === 0) {
                throw new Error(
                    `Product ${item.product_id} no longer exists`
                );
            }

            if (
                Number(products[0].quantity_on_hand) <
                Number(item.quantity)
            ) {
                throw new Error(
                    "Cannot cancel purchase because some purchased stock has already been used or sold"
                );
            }
        }

        // Reverse stock and record outgoing movements
        for (const item of items) {
            await connection.execute(
                `UPDATE products
                 SET quantity_on_hand = quantity_on_hand - ?
                 WHERE product_id = ?`,
                [item.quantity, item.product_id]
            );

            await connection.execute(
                `INSERT INTO stock_movements
                (
                    product_id,
                    user_id,
                    purchase_id,
                    movement_type,
                    direction,
                    quantity,
                    reference_number,
                    notes
                )
                VALUES (?, ?, ?, 'adjustment', 'OUT', ?, ?, ?)`,
                [
                    item.product_id,
                    userId,
                    purchaseId,
                    item.quantity,
                    purchase.purchase_number,
                    "Purchase cancellation stock reversal"
                ]
            );
        }

        // Update purchase status
        await connection.execute(
            `UPDATE purchases
             SET status = 'cancelled'
             WHERE purchase_id = ?`,
            [purchaseId]
        );

        await connection.commit();

        return true;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}


module.exports = {
    createPurchase,
    getPurchaseById,
    getAllPurchases,
    countPurchases,
    cancelPurchase
};
