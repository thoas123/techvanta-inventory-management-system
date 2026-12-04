
const pool = require("../config/db");

// 1. MANAGEMENT DASHBOARD SUMMARY
async function getDashboardSummary() {
    const [rows] = await pool.execute(
        `SELECT
            (SELECT COUNT(*) FROM products
             WHERE status = 'active') AS total_products,

            (SELECT COUNT(*) FROM categories)
                AS total_categories,

            (SELECT COUNT(*) FROM suppliers
             WHERE status = 'active') AS total_suppliers,

            (SELECT COUNT(*) FROM users
             WHERE status = 'active') AS total_users,

            (SELECT COALESCE(
                SUM(quantity_on_hand * cost_price), 0
             )
             FROM products
             WHERE status = 'active') AS inventory_value,

            (SELECT COUNT(*) FROM products
             WHERE status = 'active'
             AND quantity_on_hand <= reorder_level)
                AS low_stock_products,

            (SELECT COUNT(*) FROM sales
             WHERE status = 'completed'
             AND sale_date >= CURDATE()
             AND sale_date < CURDATE() + INTERVAL 1 DAY)
                AS today_sales_count,

            (SELECT COALESCE(SUM(total_amount), 0)
             FROM sales
             WHERE status = 'completed'
             AND sale_date >= CURDATE()
             AND sale_date < CURDATE() + INTERVAL 1 DAY)
                AS today_sales_amount,

            (SELECT COALESCE(SUM(total_amount), 0)
             FROM sales
             WHERE status = 'completed'
             AND sale_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
             AND sale_date < DATE_FORMAT(
                CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01'
             ))
                AS monthly_sales_amount,

            (SELECT COALESCE(SUM(total_amount), 0)
             FROM purchases
             WHERE status = 'completed'
             AND purchase_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
             AND purchase_date < DATE_FORMAT(
                CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01'
             ))
                AS monthly_purchases_amount`
    );

    return rows[0];
}


// 2. MANAGEMENT SALES SUMMARY
async function getSalesSummary(period) {
    let sql;

    if (period === "7days") {
        sql = `
            SELECT
                DATE(sale_date) AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE status = 'completed'
            AND sale_date >= CURDATE() - INTERVAL 6 DAY
            AND sale_date < CURDATE() + INTERVAL 1 DAY
            GROUP BY DATE(sale_date)
            ORDER BY period ASC
        `;
    } else if (period === "30days") {
        sql = `
            SELECT
                DATE(sale_date) AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE status = 'completed'
            AND sale_date >= CURDATE() - INTERVAL 29 DAY
            AND sale_date < CURDATE() + INTERVAL 1 DAY
            GROUP BY DATE(sale_date)
            ORDER BY period ASC
        `;
    } else {
        sql = `
            SELECT
                DATE_FORMAT(sale_date, '%Y-%m') AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE status = 'completed'
            AND sale_date >= DATE_FORMAT(
                CURDATE() - INTERVAL 11 MONTH, '%Y-%m-01'
            )
            AND sale_date < DATE_FORMAT(
                CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01'
            )
            GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
            ORDER BY period ASC
        `;
    }

    const [rows] = await pool.execute(sql);

    return rows;
}


// 3. TOP-SELLING PRODUCTS
async function getTopSellingProducts() {
    const [rows] = await pool.execute(
        `SELECT
            p.product_id,
            p.product_name,
            p.sku,
            SUM(si.quantity) AS units_sold,
            SUM(si.subtotal) AS sales_revenue
         FROM sale_items si
         INNER JOIN sales s
            ON si.sale_id = s.sale_id
         INNER JOIN products p
            ON si.product_id = p.product_id
         WHERE s.status = 'completed'
         GROUP BY
            p.product_id,
            p.product_name,
            p.sku
         ORDER BY units_sold DESC
         LIMIT 10`
    );

    return rows;
}


// 4. RECENT SALES
async function getRecentSales() {
    const [rows] = await pool.execute(
        `SELECT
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
         ORDER BY s.sale_date DESC, s.sale_id DESC
         LIMIT 10`
    );

    return rows;
}


// 5. RECENT PURCHASES
async function getRecentPurchases() {
    const [rows] = await pool.execute(
        `SELECT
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
         ORDER BY p.purchase_date DESC, p.purchase_id DESC
         LIMIT 10`
    );

    return rows;
}


// 6. LOW-STOCK PRODUCTS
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
         ORDER BY quantity_on_hand ASC
         LIMIT 10`
    );

    return rows;
}


// 7. DETAILED MANAGEMENT SALES REPORT
async function getSalesReport(from, to) {
    const [rows] = await pool.execute(
        `SELECT
            s.sale_id,
            s.receipt_number,
            s.sale_date,
            u.full_name AS cashier_name,
            s.payment_method,
            s.total_amount,
            s.status,

            COALESCE(
                (SELECT SUM(si.quantity)
                 FROM sale_items si
                 WHERE si.sale_id = s.sale_id),
                0
            ) AS total_items,

            COALESCE(
                (SELECT COUNT(DISTINCT si.product_id)
                 FROM sale_items si
                 WHERE si.sale_id = s.sale_id),
                0
            ) AS different_products

         FROM sales s

         INNER JOIN users u
            ON s.user_id = u.user_id

         WHERE s.status = 'completed'
         AND s.sale_date >= ?
         AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)

         ORDER BY s.sale_date DESC, s.sale_id DESC`,
        [from, to]
    );

    return rows;
}


// 8. CASHIER PERSONAL DASHBOARD SUMMARY
async function getCashierDashboardSummary(userId) {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS total_completed_sales,

            COALESCE(SUM(
                CASE
                    WHEN sale_date >= CURDATE()
                    AND sale_date < CURDATE() + INTERVAL 1 DAY
                    THEN 1
                    ELSE 0
                END
            ), 0) AS today_sales_count,

            COALESCE(SUM(
                CASE
                    WHEN sale_date >= CURDATE()
                    AND sale_date < CURDATE() + INTERVAL 1 DAY
                    THEN total_amount
                    ELSE 0
                END
            ), 0) AS today_sales_amount,

            COALESCE(SUM(
                CASE
                    WHEN sale_date >= DATE_FORMAT(
                        CURDATE(), '%Y-%m-01'
                    )
                    AND sale_date < DATE_FORMAT(
                        CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01'
                    )
                    THEN total_amount
                    ELSE 0
                END
            ), 0) AS monthly_sales_amount

         FROM sales
         WHERE user_id = ?
         AND status = 'completed'`,
        [userId]
    );

    const [recentSales] = await pool.execute(
        `SELECT
            sale_id,
            receipt_number,
            sale_date,
            total_amount,
            payment_method,
            status
         FROM sales
         WHERE user_id = ?
         ORDER BY sale_date DESC, sale_id DESC
         LIMIT 10`,
        [userId]
    );

    return {
        ...rows[0],
        recent_sales: recentSales
    };
}


// 9. CASHIER PERSONAL SALES SUMMARY
async function getCashierSales(userId, period) {
    let sql;

    if (period === "7days") {
        sql = `
            SELECT
                DATE(sale_date) AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE user_id = ?
            AND status = 'completed'
            AND sale_date >= CURDATE() - INTERVAL 6 DAY
            AND sale_date < CURDATE() + INTERVAL 1 DAY
            GROUP BY DATE(sale_date)
            ORDER BY period ASC
        `;
    } else if (period === "30days") {
        sql = `
            SELECT
                DATE(sale_date) AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE user_id = ?
            AND status = 'completed'
            AND sale_date >= CURDATE() - INTERVAL 29 DAY
            AND sale_date < CURDATE() + INTERVAL 1 DAY
            GROUP BY DATE(sale_date)
            ORDER BY period ASC
        `;
    } else {
        sql = `
            SELECT
                DATE_FORMAT(sale_date, '%Y-%m') AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_sales
            FROM sales
            WHERE user_id = ?
            AND status = 'completed'
            AND sale_date >= DATE_FORMAT(
                CURDATE() - INTERVAL 11 MONTH, '%Y-%m-01'
            )
            AND sale_date < DATE_FORMAT(
                CURDATE() + INTERVAL 1 MONTH, '%Y-%m-01'
            )
            GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
            ORDER BY period ASC
        `;
    }

    const [rows] = await pool.execute(sql, [userId]);

    return rows;
}


module.exports = {
    getDashboardSummary,
    getSalesSummary,
    getTopSellingProducts,
    getRecentSales,
    getRecentPurchases,
    getLowStockProducts,
    getSalesReport,
    getCashierDashboardSummary,
    getCashierSales
};
