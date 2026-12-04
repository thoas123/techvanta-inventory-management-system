
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const pool = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const saleRoutes = require("./routes/saleRoutes");
const stockRoutes = require("./routes/stockRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const userRoutes = require("./routes/userRoutes");

const errorMiddleware = require("./middleware/errorMiddleware");
const activityLogRoutes = require("./routes/activityLogRoutes");
const app = express();

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TechVanta Inventory Management System API",
        health: "/api/health"
    });
});

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true
    })
);

// Request body middleware
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Inventory Management API is running"
    });
});

// Database health check
app.get("/api/health/db", async (req, res, next) => {
    try {
        const [rows] = await pool.execute("SELECT 1 AS database_status");

        res.status(200).json({
            success: true,
            message: "Database connection successful",
            database: rows[0].database_status
        });
    } catch (error) {
        next(error);
    }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/activity-logs", activityLogRoutes);

// 404 handler
app.use((req, res, next) => {
    const error = new Error(
        `Route not found: ${req.method} ${req.originalUrl}`
    );

    error.statusCode = 404;

    next(error);
});

// Centralized error handler
app.use(errorMiddleware);

module.exports = app;
