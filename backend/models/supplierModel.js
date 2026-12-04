
const pool = require("../config/db");

// CREATE SUPPLIER
async function createSupplier(supplier) {
    const {
        supplier_name,
        contact_person,
        phone,
        email,
        address
    } = supplier;

    const [result] = await pool.execute(
        `INSERT INTO suppliers
        (
            supplier_name,
            contact_person,
            phone,
            email,
            address
        )
        VALUES (?, ?, ?, ?, ?)`,
        [
            supplier_name,
            contact_person || null,
            phone || null,
            email || null,
            address || null
        ]
    );

    return result.insertId;
}


// GET ALL SUPPLIERS
async function getAllSuppliers(search = "", status = "") {
    let sql = `
        SELECT
            s.supplier_id,
            s.supplier_name,
            s.contact_person,
            s.phone,
            s.email,
            s.address,
            s.status,
            s.created_at,
            COUNT(p.purchase_id) AS total_purchases
        FROM suppliers s
        LEFT JOIN purchases p
            ON s.supplier_id = p.supplier_id
        WHERE (
            s.supplier_name LIKE ?
            OR s.contact_person LIKE ?
            OR s.phone LIKE ?
            OR s.email LIKE ?
        )
    `;

    const searchValue = `%${search}%`;

    const params = [
        searchValue,
        searchValue,
        searchValue,
        searchValue
    ];

    if (status) {
        sql += " AND s.status = ?";
        params.push(status);
    }

    sql += `
        GROUP BY
            s.supplier_id,
            s.supplier_name,
            s.contact_person,
            s.phone,
            s.email,
            s.address,
            s.status,
            s.created_at
        ORDER BY s.created_at DESC
    `;

    const [rows] = await pool.execute(sql, params);

    return rows;
}


// GET SUPPLIER BY ID
async function getSupplierById(supplierId) {
    const [rows] = await pool.execute(
        `SELECT
            s.supplier_id,
            s.supplier_name,
            s.contact_person,
            s.phone,
            s.email,
            s.address,
            s.status,
            s.created_at,
            COUNT(p.purchase_id) AS total_purchases
         FROM suppliers s
         LEFT JOIN purchases p
            ON s.supplier_id = p.supplier_id
         WHERE s.supplier_id = ?
         GROUP BY
            s.supplier_id,
            s.supplier_name,
            s.contact_person,
            s.phone,
            s.email,
            s.address,
            s.status,
            s.created_at`,
        [supplierId]
    );

    return rows[0] || null;
}


// UPDATE SUPPLIER
async function updateSupplier(supplierId, supplier) {
    const {
        supplier_name,
        contact_person,
        phone,
        email,
        address
    } = supplier;

    const [result] = await pool.execute(
        `UPDATE suppliers
         SET
            supplier_name = ?,
            contact_person = ?,
            phone = ?,
            email = ?,
            address = ?
         WHERE supplier_id = ?`,
        [
            supplier_name,
            contact_person || null,
            phone || null,
            email || null,
            address || null,
            supplierId
        ]
    );

    return result.affectedRows;
}


// CHANGE SUPPLIER STATUS
async function updateSupplierStatus(supplierId, status) {
    const [result] = await pool.execute(
        `UPDATE suppliers
         SET status = ?
         WHERE supplier_id = ?`,
        [status, supplierId]
    );

    return result.affectedRows;
}


// GET SUPPLIER PURCHASE HISTORY
async function getSupplierPurchases(supplierId) {
    const [rows] = await pool.execute(
        `SELECT
            p.purchase_id,
            p.purchase_number,
            p.purchase_date,
            p.total_amount,
            p.status,
            u.full_name AS recorded_by
         FROM purchases p
         INNER JOIN users u
            ON p.user_id = u.user_id
         WHERE p.supplier_id = ?
         ORDER BY p.purchase_date DESC`,
        [supplierId]
    );

    return rows;
}


module.exports = {
    createSupplier,
    getAllSuppliers,
    getSupplierById,
    updateSupplier,
    updateSupplierStatus,
    getSupplierPurchases
};
