
const pool = require("../config/db");
const crypto = require("crypto");

const VALID_PAYMENT_METHODS = ["cash", "mpesa", "bank", "card"];
const VALID_SALE_STATUSES = ["completed", "cancelled"];

// Convert a decimal database value into integer cents.
// This avoids floating-point arithmetic errors when calculating totals.
function toCents(value) {
    if (value === null || value === undefined) {
        throw new Error("Product selling price is missing");
    }

    const price = String(value);

    if (!/^\d{1,10}(\.\d{1,2})?$/.test(price)) {
        throw new Error("Invalid product selling price");
    }

    const [whole, fraction = ""] = price.split(".");
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

    if (!Number.isSafeInteger(cents) || cents < 0) {
        throw new Error("Invalid product selling price");
    }

    return cents;
}

// Convert integer cents into a DECIMAL-compatible string.
function formatMoney(cents) {
    return (cents / 100).toFixed(2);
}

// Validate positive integer IDs.
function validateId(id, fieldName = "ID") {
    const value = Number(id);

    if (!Number.isSafeInteger(value) || value < 1) {
        throw new Error(`Invalid ${fieldName}`);
    }

    return value;
}


// CREATE SALE
async function createSale(sale, userId) {
    const connection = await pool.getConnection();
    let transactionStarted = false;

    try {
        await connection.beginTransaction();
        transactionStarted = true;

        userId = validateId(userId, "user ID");

        if (!sale || !Array.isArray(sale.items) || sale.items.length === 0) {
            throw new Error("A sale must contain at least one product");
        }

        // Validate payment method.
        if (!VALID_PAYMENT_METHODS.includes(sale.payment_method)) {
            throw new Error("Invalid payment method");
        }

        // Validate notes.
        if (
            sale.notes !== undefined &&
            sale.notes !== null &&
            typeof sale.notes !== "string"
        ) {
            throw new Error("Sale notes must be text");
        }

        // Validate product IDs and quantities.
        const validatedItems = sale.items.map(item => {
            const productId = validateId(item.product_id, "product ID");
            const quantity = Number(item.quantity);

            if (!Number.isSafeInteger(quantity) || quantity < 1) {
                throw new Error("Sale quantity must be a positive whole number");
            }

            return {
                product_id: productId,
                quantity
            };
        });

        // Reject duplicate products.
        const productIds = validatedItems.map(item => item.product_id);

        if (new Set(productIds).size !== productIds.length) {
            throw new Error("A product must appear only once in a sale");
        }

        // Lock products in consistent order to reduce deadlock risk.
        const sortedItems = [...validatedItems].sort(
            (a, b) => a.product_id - b.product_id
        );

        let totalAmountCents = 0;
        const saleItems = [];

        for (const item of sortedItems) {
            const [products] = await connection.execute(
                `SELECT
                    product_id,
                    product_name,
                    selling_price,
                    quantity_on_hand,
                    status
                 FROM products
                 WHERE product_id = ?
                 FOR UPDATE`,
                [item.product_id]
            );

            if (products.length === 0) {
                throw new Error(`Product ${item.product_id} does not exist`);
            }

            const product = products[0];

            if (product.status !== "active") {
                throw new Error(
                    `Product ${product.product_name} is inactive`
                );
            }

            const availableStock = Number(product.quantity_on_hand);

            if (
                !Number.isSafeInteger(availableStock) ||
                availableStock < 0
            ) {
                throw new Error(
                    `Invalid stock quantity for ${product.product_name}`
                );
            }

            if (availableStock < item.quantity) {
                throw new Error(
                    `Insufficient stock for ${product.product_name}. Available: ${availableStock}`
                );
            }

            // Convert selling price into cents.
            const unitPriceCents = toCents(product.selling_price);

            const subtotalCents = unitPriceCents * item.quantity;

            if (!Number.isSafeInteger(subtotalCents)) {
                throw new Error("Sale amount is too large");
            }

            totalAmountCents += subtotalCents;

            if (!Number.isSafeInteger(totalAmountCents)) {
                throw new Error("Total sale amount is too large");
            }

            saleItems.push({
                product_id: product.product_id,
                product_name: product.product_name,
                quantity: item.quantity,
                unit_price: formatMoney(unitPriceCents),
                subtotal: formatMoney(subtotalCents)
            });
        }

        // Generate unique receipt number.
        const receiptNumber =
            "REC-" +
            Date.now() +
            "-" +
            crypto.randomBytes(3).toString("hex").toUpperCase();

        // Create the sale record.
        const [saleResult] = await connection.execute(
            `INSERT INTO sales
            (
                receipt_number,
                user_id,
                total_amount,
                payment_method,
                status,
                notes
            )
            VALUES (?, ?, ?, ?, 'completed', ?)`,
            [
                receiptNumber,
                userId,
                formatMoney(totalAmountCents),
                sale.payment_method,
                sale.notes ? sale.notes.trim() : null
            ]
        );

        const saleId = saleResult.insertId;

        // Save sale items, deduct stock and record stock movements.
        for (const item of saleItems) {
            await connection.execute(
                `INSERT INTO sale_items
                (
                    sale_id,
                    product_id,
                    quantity,
                    unit_price,
                    subtotal
                )
                VALUES (?, ?, ?, ?, ?)`,
                [
                    saleId,
                    item.product_id,
                    item.quantity,
                    item.unit_price,
                    item.subtotal
                ]
            );

            const [updateResult] = await connection.execute(
                `UPDATE products
                 SET quantity_on_hand = quantity_on_hand - ?
                 WHERE product_id = ?
                   AND quantity_on_hand >= ?`,
                [
                    item.quantity,
                    item.product_id,
                    item.quantity
                ]
            );

            if (updateResult.affectedRows !== 1) {
                throw new Error(
                    `Stock update failed for product ${item.product_id}`
                );
            }

            await connection.execute(
                `INSERT INTO stock_movements
                (
                    product_id,
                    user_id,
                    sale_id,
                    movement_type,
                    direction,
                    quantity,
                    reference_number,
                    notes
                )
                VALUES (?, ?, ?, 'sale', 'OUT', ?, ?, ?)`,
                [
                    item.product_id,
                    userId,
                    saleId,
                    item.quantity,
                    receiptNumber,
                    "Product sold to customer"
                ]
            );
        }

        await connection.commit();
        transactionStarted = false;

        return {
            sale_id: saleId,
            receipt_number: receiptNumber,
            total_amount: formatMoney(totalAmountCents),
            payment_method: sale.payment_method,
            status: "completed",
            items: saleItems
        };

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        throw error;

    } finally {
        connection.release();
    }
}


// GET ONE SALE / RECEIPT
async function getSaleById(saleId, userId = null) {
    saleId = validateId(saleId, "sale ID");

    let sql = `
        SELECT
            s.*,
            u.full_name AS cashier_name
        FROM sales s
        INNER JOIN users u
            ON s.user_id = u.user_id
        WHERE s.sale_id = ?
    `;

    const params = [saleId];

    if (userId !== null) {
        userId = validateId(userId, "user ID");
        sql += " AND s.user_id = ?";
        params.push(userId);
    }

    const [sales] = await pool.execute(sql, params);

    if (sales.length === 0) {
        return null;
    }

    const [items] = await pool.execute(
        `SELECT
            si.sale_item_id,
            si.product_id,
            p.product_name,
            p.sku,
            si.quantity,
            si.unit_price,
            si.subtotal
         FROM sale_items si
         LEFT JOIN products p
            ON si.product_id = p.product_id
         WHERE si.sale_id = ?
         ORDER BY si.sale_item_id ASC`,
        [saleId]
    );

    return {
        ...sales[0],
        items
    };
}


// GET ALL SALES
async function getAllSales({
    status = "",
    limit = 10,
    offset = 0,
    userId = null
}) {
    limit = Number(limit);
    offset = Number(offset);

    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
        throw new Error("Invalid sales page limit");
    }

    if (!Number.isSafeInteger(offset) || offset < 0) {
        throw new Error("Invalid sales page offset");
    }

    let sql = `
        SELECT
            s.sale_id,
            s.receipt_number,
            s.sale_date,
            s.total_amount,
            s.payment_method,
            s.status,
            u.full_name AS cashier_name
        FROM sales s
        INNER JOIN users u
            ON s.user_id = u.user_id
        WHERE 1 = 1
    `;

    const params = [];

    if (userId !== null) {
        userId = validateId(userId, "user ID");
        sql += " AND s.user_id = ?";
        params.push(userId);
    }

    if (status) {
        if (!VALID_SALE_STATUSES.includes(status)) {
            throw new Error("Invalid sale status");
        }

        sql += " AND s.status = ?";
        params.push(status);
    }

    sql += " ORDER BY s.sale_date DESC LIMIT ? OFFSET ?";

    params.push(limit, offset);

    const [rows] = await pool.execute(sql, params);

    return rows;
}


// COUNT SALES
async function countSales(status = "", userId = null) {
    let sql = `
        SELECT COUNT(*) AS total
        FROM sales
        WHERE 1 = 1
    `;

    const params = [];

    if (userId !== null) {
        userId = validateId(userId, "user ID");
        sql += " AND user_id = ?";
        params.push(userId);
    }

    if (status) {
        if (!VALID_SALE_STATUSES.includes(status)) {
            throw new Error("Invalid sale status");
        }

        sql += " AND status = ?";
        params.push(status);
    }

    const [rows] = await pool.execute(sql, params);

    return Number(rows[0].total);
}


// CANCEL SALE
async function cancelSale(saleId, userId) {
    const connection = await pool.getConnection();
    let transactionStarted = false;

    try {
        await connection.beginTransaction();
        transactionStarted = true;

        saleId = validateId(saleId, "sale ID");
        userId = validateId(userId, "user ID");

        // Lock the sale record.
        const [sales] = await connection.execute(
            `SELECT
                sale_id,
                receipt_number,
                status
             FROM sales
             WHERE sale_id = ?
             FOR UPDATE`,
            [saleId]
        );

        if (sales.length === 0) {
            throw new Error("Sale not found");
        }

        const sale = sales[0];

        if (sale.status !== "completed") {
            throw new Error("Only completed sales can be cancelled");
        }

        // Retrieve sale items.
        const [items] = await connection.execute(
            `SELECT
                product_id,
                quantity
             FROM sale_items
             WHERE sale_id = ?
             ORDER BY product_id
             FOR UPDATE`,
            [saleId]
        );

        if (items.length === 0) {
            throw new Error("Sale has no items to restore");
        }

        // Restore stock and record return movements.
        for (const item of items) {
            const [updateResult] = await connection.execute(
                `UPDATE products
                 SET quantity_on_hand = quantity_on_hand + ?
                 WHERE product_id = ?`,
                [
                    item.quantity,
                    item.product_id
                ]
            );

            if (updateResult.affectedRows !== 1) {
                throw new Error(
                    `Could not restore stock for product ${item.product_id}`
                );
            }

            await connection.execute(
                `INSERT INTO stock_movements
                (
                    product_id,
                    user_id,
                    sale_id,
                    movement_type,
                    direction,
                    quantity,
                    reference_number,
                    notes
                )
                VALUES (?, ?, ?, 'return', 'IN', ?, ?, ?)`,
                [
                    item.product_id,
                    userId,
                    saleId,
                    item.quantity,
                    sale.receipt_number,
                    "Stock restored after sale cancellation"
                ]
            );
        }

        // Mark the sale as cancelled.
        await connection.execute(
            `UPDATE sales
             SET status = 'cancelled'
             WHERE sale_id = ?`,
            [saleId]
        );

        await connection.commit();
        transactionStarted = false;

        return true;

    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }

        throw error;

    } finally {
        connection.release();
    }
}


module.exports = {
    createSale,
    getSaleById,
    getAllSales,
    countSales,
    cancelSale
};
