
const dashboardModel = require("../models/dashboardModel");
const { validationResult } = require("express-validator");


// GET MANAGEMENT DASHBOARD SUMMARY
async function getDashboardSummary(req, res, next) {
    try {
        const summary =
            await dashboardModel.getDashboardSummary();

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        next(error);
    }
}


// GET MANAGEMENT SALES SUMMARY
async function getSalesSummary(req, res, next) {
    try {
        const period = req.query.period || "7days";

        const sales =
            await dashboardModel.getSalesSummary(period);

        res.status(200).json({
            success: true,
            period,
            data: sales
        });
    } catch (error) {
        next(error);
    }
}


// GET TOP-SELLING PRODUCTS
async function getTopSellingProducts(req, res, next) {
    try {
        const products =
            await dashboardModel.getTopSellingProducts();

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        next(error);
    }
}


// GET RECENT SALES
async function getRecentSales(req, res, next) {
    try {
        const sales =
            await dashboardModel.getRecentSales();

        res.status(200).json({
            success: true,
            data: sales
        });
    } catch (error) {
        next(error);
    }
}


// GET RECENT PURCHASES
async function getRecentPurchases(req, res, next) {
    try {
        const purchases =
            await dashboardModel.getRecentPurchases();

        res.status(200).json({
            success: true,
            data: purchases
        });
    } catch (error) {
        next(error);
    }
}


// GET LOW-STOCK PRODUCTS
async function getLowStockProducts(req, res, next) {
    try {
        const products =
            await dashboardModel.getLowStockProducts();

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        next(error);
    }
}


// GET DETAILED SALES REPORT
async function getSalesReport(req, res, next) {
    try {
        const { from, to } = req.query;

        if (from > to) {
            return res.status(400).json({
                success: false,
                message: "The from date cannot be later than the to date"
            });
        }

        const report =
            await dashboardModel.getSalesReport(from, to);

        const totalRevenue = report.reduce(
            (sum, sale) => sum + Number(sale.total_amount || 0),
            0
        );

        res.status(200).json({
            success: true,
            date_range: { from, to },
            total_transactions: report.length,
            total_revenue: totalRevenue.toFixed(2),
            data: report
        });
    } catch (error) {
        next(error);
    }
}


// GET CASHIER PERSONAL DASHBOARD SUMMARY
async function getCashierDashboardSummary(req, res, next) {
    try {
        const userId = req.user.user_id;

        const summary =
            await dashboardModel.getCashierDashboardSummary(userId);

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        next(error);
    }
}


// GET CASHIER PERSONAL SALES SUMMARY
async function getCashierSales(req, res, next) {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const userId = req.user.user_id;
        const period = req.query.period || "7days";

        const sales =
            await dashboardModel.getCashierSales(userId, period);

        res.status(200).json({
            success: true,
            period,
            data: sales
        });
    } catch (error) {
        next(error);
    }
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
