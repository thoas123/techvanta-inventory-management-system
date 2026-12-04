
import { useEffect, useMemo, useState } from "react";
import {
    FileDown,
    RefreshCw,
    TrendingUp,
    ShoppingCart,
    Package,
    DollarSign,
    CalendarDays,
    FileText
} from "lucide-react";

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import api from "../../services/api";

import "../../styles/reports.css";

// Format currency
const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2
    }).format(Number(value) || 0);
};

// Format numbers
const formatNumber = (value) => {
    return new Intl.NumberFormat("en-KE").format(Number(value) || 0);
};

// Format dates without timezone shifting
const formatDate = (value) => {
    if (!value) return "N/A";

    const dateString = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const [year, month, day] = dateString.split("-");
        return `${day}/${month}/${year}`;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString("en-KE");
};

// Get date in YYYY-MM-DD format
const getDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Extract API payload
const getPayload = (response) => {
    return response?.data?.data ?? response?.data ?? {};
};

// Extract arrays from API responses
const extractArray = (payload, keys = []) => {
    if (Array.isArray(payload)) {
        return payload;
    }

    if (!payload || typeof payload !== "object") {
        return [];
    }

    for (const key of keys) {
        if (Array.isArray(payload[key])) {
            return payload[key];
        }
    }

    return [];
};

// Reports Component
function Reports() {
    const today = getDateString(new Date());

    const previousDate = new Date();
    previousDate.setDate(previousDate.getDate() - 30);

    const [period, setPeriod] = useState("30days");

    const [startDate, setStartDate] = useState(
        getDateString(previousDate)
    );

    const [endDate, setEndDate] = useState(today);

    const [summary, setSummary] = useState({
        total_sales: 0,
        total_transactions: 0,
        data: []
    });

    const [topProducts, setTopProducts] = useState([]);
    const [recentSales, setRecentSales] = useState([]);
    const [recentPurchases, setRecentPurchases] = useState([]);
    const [salesReport, setSalesReport] = useState([]);

    const [loading, setLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch dashboard reports
    const fetchDashboardReports = async () => {
        setLoading(true);
        setError("");

        try {
            const [
                summaryResponse,
                productsResponse,
                salesResponse,
                purchasesResponse
            ] = await Promise.all([
                api.get("/dashboard/sales-summary", {
                    params: { period }
                }),

                api.get("/dashboard/top-products"),

                api.get("/dashboard/recent-sales"),

                api.get("/dashboard/recent-purchases")
            ]);

            // Process sales summary
            const summaryData = getPayload(summaryResponse);

            const dailySales = extractArray(summaryData, [
                "data",
                "sales"
            ]);

            const totalRevenue = dailySales.reduce(
                (total, item) => {
                    return total + Number(item.total_sales || 0);
                },
                0
            );

            const totalTransactions = dailySales.reduce(
                (total, item) => {
                    return total + Number(item.total_transactions || 0);
                },
                0
            );

            setSummary({
                total_sales: totalRevenue,
                total_transactions: totalTransactions,
                data: dailySales
            });

            // Process top products
            const productsData = getPayload(productsResponse);

            setTopProducts(
                extractArray(productsData, [
                    "products",
                    "topProducts",
                    "top_products"
                ])
            );

            // Process recent sales
            const salesData = getPayload(salesResponse);

            setRecentSales(
                extractArray(salesData, [
                    "sales",
                    "recentSales",
                    "recent_sales"
                ])
            );

            // Process recent purchases
            const purchasesData = getPayload(purchasesResponse);

            setRecentPurchases(
                extractArray(purchasesData, [
                    "purchases",
                    "recentPurchases",
                    "recent_purchases"
                ])
            );

        } catch (err) {
            console.error("Reports loading error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load reports. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Load reports when period changes
    useEffect(() => {
        fetchDashboardReports();
    }, [period]);

    // Generate sales report
    const generateSalesReport = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!startDate || !endDate) {
            setError("Please select both dates.");
            return;
        }

        if (startDate > endDate) {
            setError("Start date cannot be after end date.");
            return;
        }

        setReportLoading(true);

        try {
            const response = await api.get(
                "/dashboard/sales-report",
                {
                    params: {
                        from: startDate,
                        to: endDate
                    }
                }
            );

            const payload = getPayload(response);

            const reportRows = extractArray(payload, [
                "sales",
                "reports",
                "transactions",
                "results",
                "rows"
            ]);

            setSalesReport(reportRows);

            setSuccess(
                reportRows.length > 0
                    ? `Report generated successfully. ${reportRows.length} records found.`
                    : "Report generated successfully, but no sales were found for the selected period."
            );

        } catch (err) {
            console.error("Sales report error:", err);

            const validationErrors = err.response?.data?.errors;

            if (Array.isArray(validationErrors)) {
                setError(
                    validationErrors
                        .map((item) => item.msg)
                        .join(", ")
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to generate sales report."
                );
            }

            setSalesReport([]);
        } finally {
            setReportLoading(false);
        }
    };

    // Calculate generated report totals
    const reportTotals = useMemo(() => {
        const totalRevenue = salesReport.reduce(
            (total, sale) => {
                return total + Number(
                    sale.total_amount ?? sale.total ?? 0
                );
            },
            0
        );

        const totalItems = salesReport.reduce(
            (total, sale) => {
                const itemQuantity =
                    sale.total_items ??
                    sale.quantity ??
                    (Array.isArray(sale.items)
                        ? sale.items.reduce(
                            (sum, item) => sum + Number(item.quantity || 0),
                            0
                        )
                        : 0);

                return total + Number(itemQuantity);
            },
            0
        );

        return {
            totalRevenue,
            totalTransactions: salesReport.length,
            totalItems
        };
    }, [salesReport]);

    // Prepare sales chart data
    const salesChartData = useMemo(() => {
        return (summary.data || []).map((item) => ({
            date: formatDate(item.sale_day || item.sale_date || item.date),
            sales: Number(item.total_sales || 0)
        }));
    }, [summary]);

    // Prepare top products chart data
    const topProductsChartData = useMemo(() => {
        return topProducts.map((product) => ({
            name: product.product_name || product.name || "Unknown",
            quantity: Number(
                product.total_quantity ??
                product.quantity_sold ??
                product.quantity ??
                0
            )
        }));
    }, [topProducts]);

    // Generate PDF report
    const exportSalesReport = () => {
        if (!salesReport.length) {
            setError("There is no sales report data to export.");
            return;
        }

        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const generatedDate = new Date().toLocaleDateString("en-KE");

        // Company heading
        doc.setFillColor(15, 23, 42);
        doc.rect(0, 0, pageWidth, 38, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);
        doc.text("TECHVANTA SUPPLIES", 14, 17);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Inventory Management System", 14, 25);
        doc.text("Sales Report", 14, 32);

        // Report information
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);

        doc.text(
            `Reporting Period: ${formatDate(startDate)} - ${formatDate(endDate)}`,
            14,
            48
        );

        doc.text(
            `Generated On: ${generatedDate}`,
            pageWidth - 14,
            48,
            { align: "right" }
        );

        // Summary table
        autoTable(doc, {
            startY: 55,
            head: [["Report Summary", "Value"]],
            body: [
                [
                    "Total Sales Revenue",
                    formatCurrency(reportTotals.totalRevenue)
                ],
                [
                    "Total Transactions",
                    formatNumber(reportTotals.totalTransactions)
                ],
                [
                    "Total Items Sold",
                    formatNumber(reportTotals.totalItems)
                ]
            ],
            theme: "grid",
            margin: {
                left: 14,
                right: 14
            },
            headStyles: {
                fillColor: [30, 64, 175],
                textColor: 255
            },
            styles: {
                fontSize: 9,
                cellPadding: 4
            },
            columnStyles: {
                0: { cellWidth: 80 },
                1: { cellWidth: 60 }
            }
        });

        // Detailed sales table
        const tableRows = salesReport.map((sale) => {
            const cashier =
                sale.cashier_name ||
                sale.full_name ||
                sale.user_name ||
                "N/A";

            const receipt =
                sale.receipt_number ||
                sale.reference_number ||
                "N/A";

            const amount = Number(
                sale.total_amount ?? sale.total ?? 0
            );

            return [
                receipt,
                formatDate(sale.sale_date || sale.created_at),
                cashier,
                String(sale.payment_method || "N/A").toUpperCase(),
                formatCurrency(amount),
                sale.status || "Completed"
            ];
        });

        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 12,
            head: [[
                "Receipt Number",
                "Date",
                "Cashier",
                "Payment Method",
                "Amount (KES)",
                "Status"
            ]],
            body: tableRows,
            theme: "striped",
            margin: {
                left: 14,
                right: 14,
                bottom: 20
            },
            headStyles: {
                fillColor: [30, 64, 175],
                textColor: 255
            },
            styles: {
                fontSize: 8,
                cellPadding: 3
            },
            columnStyles: {
                4: {
                    halign: "right"
                }
            },
            didDrawPage: () => {
                doc.setFontSize(8);
                doc.setTextColor(100, 116, 139);

                doc.text(
                    "TechVanta Supplies - Sales Report",
                    14,
                    pageHeight - 8
                );

                doc.text(
                    `Page ${doc.internal.getNumberOfPages()}`,
                    pageWidth - 14,
                    pageHeight - 8,
                    { align: "right" }
                );
            }
        });

        doc.save(
            `TechVanta_Sales_Report_${startDate}_to_${endDate}.pdf`
        );
    };

    // Refresh reports
    const handleRefresh = () => {
        fetchDashboardReports();
    };

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <div className="dashboard-main">

                <Header />

                <main className="dashboard-content reports-page">

                    {/* Page Heading */}

                    <div className="reports-heading">
                        <div>
                            <h1>Reports & Analytics</h1>
                            <p>
                                Monitor business performance and analyze sales activities.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="reports-refresh-button"
                            onClick={handleRefresh}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Refresh
                        </button>
                    </div>

                    {/* Messages */}

                    {error && (
                        <div className="reports-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="reports-success">
                            {success}
                        </div>
                    )}

                    {/* Sales Overview */}

                    <section className="reports-section">

                        <div className="reports-section-heading">
                            <h2>Sales Overview</h2>

                            <select
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                className="reports-period-select"
                            >
                                <option value="7days">Last 7 Days</option>
                                <option value="30days">Last 30 Days</option>
                                <option value="12months">Last 12 Months</option>
                            </select>
                        </div>

                        <div className="reports-summary-grid">

                            <div className="reports-summary-card">
                                <div className="reports-card-icon blue">
                                    <DollarSign size={21} />
                                </div>

                                <h3>Sales Revenue</h3>

                                <strong>
                                    {loading
                                        ? "Loading..."
                                        : formatCurrency(summary.total_sales)}
                                </strong>

                                <span>For selected period</span>
                            </div>

                            <div className="reports-summary-card">
                                <div className="reports-card-icon green">
                                    <ShoppingCart size={21} />
                                </div>

                                <h3>Total Transactions</h3>

                                <strong>
                                    {loading
                                        ? "Loading..."
                                        : formatNumber(summary.total_transactions)}
                                </strong>

                                <span>Recorded sales</span>
                            </div>

                            <div className="reports-summary-card">
                                <div className="reports-card-icon purple">
                                    <Package size={21} />
                                </div>

                                <h3>Top Products</h3>

                                <strong>
                                    {loading
                                        ? "Loading..."
                                        : formatNumber(topProducts.length)}
                                </strong>

                                <span>Products with sales activity</span>
                            </div>

                            <div className="reports-summary-card">
                                <div className="reports-card-icon orange">
                                    <TrendingUp size={21} />
                                </div>

                                <h3>Recent Sales</h3>

                                <strong>
                                    {loading
                                        ? "Loading..."
                                        : formatNumber(recentSales.length)}
                                </strong>

                                <span>Latest recorded transactions</span>
                            </div>

                        </div>

                    </section>

                    {/* Performance Charts */}

                    <section className="reports-section">

                        <div className="reports-section-heading">
                            <h2>Performance Analytics</h2>
                        </div>

                        <div className="reports-chart-grid">

                            <div className="reports-chart-card">

                                <h3>Sales Performance</h3>

                                <div className="reports-chart-container">

                                    {salesChartData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={salesChartData}>
                                                <defs>
                                                    <linearGradient
                                                        id="salesGradient"
                                                        x1="0"
                                                        y1="0"
                                                        x2="0"
                                                        y2="1"
                                                    >
                                                        <stop
                                                            offset="5%"
                                                            stopColor="#2563eb"
                                                            stopOpacity={0.25}
                                                        />

                                                        <stop
                                                            offset="95%"
                                                            stopColor="#2563eb"
                                                            stopOpacity={0}
                                                        />
                                                    </linearGradient>
                                                </defs>

                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                />

                                                <XAxis
                                                    dataKey="date"
                                                    tick={{ fontSize: 11 }}
                                                />

                                                <YAxis
                                                    tick={{ fontSize: 11 }}
                                                />

                                                <Tooltip
                                                    formatter={(value) =>
                                                        formatCurrency(value)
                                                    }
                                                />

                                                <Area
                                                    type="monotone"
                                                    dataKey="sales"
                                                    stroke="#2563eb"
                                                    strokeWidth={3}
                                                    fill="url(#salesGradient)"
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="reports-empty">
                                            No sales chart data available.
                                        </div>
                                    )}

                                </div>

                            </div>

                            <div className="reports-chart-card">

                                <h3>Top Selling Products</h3>

                                <div className="reports-chart-container">

                                    {topProductsChartData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart
                                                data={topProductsChartData}
                                                layout="vertical"
                                                margin={{
                                                    left: 15,
                                                    right: 15
                                                }}
                                            >
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    horizontal={false}
                                                />

                                                <XAxis
                                                    type="number"
                                                    tick={{ fontSize: 11 }}
                                                />

                                                <YAxis
                                                    type="category"
                                                    dataKey="name"
                                                    width={110}
                                                    tick={{ fontSize: 10 }}
                                                />

                                                <Tooltip />

                                                <Bar
                                                    dataKey="quantity"
                                                    fill="#2563eb"
                                                    radius={[0, 5, 5, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="reports-empty">
                                            No top-selling products available.
                                        </div>
                                    )}

                                </div>

                            </div>

                        </div>

                    </section>

                    {/* Generate Sales Report */}

                    <section className="reports-section">

                        <div className="reports-section-heading">
                            <h2>Generate Sales Report</h2>
                        </div>

                        <div className="reports-filter-card">

                            <div className="reports-filter-description">
                                <CalendarDays size={20} />

                                <p>
                                    Select a date range to generate a detailed sales report.
                                </p>
                            </div>

                            <form
                                className="reports-filter-form"
                                onSubmit={generateSalesReport}
                            >

                                <div className="reports-filter-group">
                                    <label htmlFor="startDate">
                                        From Date
                                    </label>

                                    <input
                                        type="date"
                                        id="startDate"
                                        value={startDate}
                                        max={endDate || today}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="reports-filter-group">
                                    <label htmlFor="endDate">
                                        To Date
                                    </label>

                                    <input
                                        type="date"
                                        id="endDate"
                                        value={endDate}
                                        min={startDate}
                                        max={today}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="reports-generate-button"
                                    disabled={reportLoading}
                                >
                                    {reportLoading ? (
                                        <>
                                            <RefreshCw size={16} />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <FileText size={16} />
                                            Generate Report
                                        </>
                                    )}
                                </button>

                            </form>

                        </div>

                    </section>

                    {/* Generated Sales Report */}

                    {salesReport.length > 0 && (
                        <section className="reports-section">

                            <div className="reports-table-card">

                                <div className="reports-table-heading">

                                    <div>
                                        <h2>Generated Sales Report</h2>

                                        <p>
                                            {formatDate(startDate)} to {formatDate(endDate)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="reports-export-button"
                                        onClick={exportSalesReport}
                                    >
                                        <FileDown size={17} />
                                        Export PDF
                                    </button>

                                </div>

                                <div className="reports-summary-grid report-result-summary">

                                    <div className="reports-summary-card">
                                        <h3>Total Revenue</h3>

                                        <strong>
                                            {formatCurrency(reportTotals.totalRevenue)}
                                        </strong>
                                    </div>

                                    <div className="reports-summary-card">
                                        <h3>Transactions</h3>

                                        <strong>
                                            {formatNumber(reportTotals.totalTransactions)}
                                        </strong>
                                    </div>

                                    <div className="reports-summary-card">
                                        <h3>Items Sold</h3>

                                        <strong>
                                            {formatNumber(reportTotals.totalItems)}
                                        </strong>
                                    </div>

                                </div>

                                <div className="reports-table-wrapper">

                                    <table className="reports-table">

                                        <thead>
                                            <tr>
                                                <th>Receipt Number</th>
                                                <th>Date</th>
                                                <th>Cashier</th>
                                                <th>Payment Method</th>
                                                <th>Amount</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {salesReport.map((sale, index) => (
                                                <tr
                                                    key={
                                                        sale.sale_id ||
                                                        sale.receipt_number ||
                                                        index
                                                    }
                                                >
                                                    <td>
                                                        {sale.receipt_number || "N/A"}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            sale.sale_date ||
                                                            sale.created_at
                                                        )}
                                                    </td>

                                                    <td>
                                                        {sale.cashier_name ||
                                                            sale.full_name ||
                                                            sale.user_name ||
                                                            "N/A"}
                                                    </td>

                                                    <td>
                                                        {sale.payment_method || "N/A"}
                                                    </td>

                                                    <td>
                                                        {formatCurrency(
                                                            sale.total_amount ??
                                                            sale.total ??
                                                            0
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`reports-status ${(sale.status || "completed").toLowerCase()}`}
                                                        >
                                                            {sale.status || "Completed"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            </div>

                        </section>
                    )}

                    {/* Recent Business Activity */}

                    <section className="reports-section">

                        <div className="reports-section-heading">
                            <h2>Recent Business Activity</h2>
                        </div>

                        <div className="reports-recent-grid">

                            <div className="reports-table-card">

                                <div className="reports-table-heading">
                                    <h2>Recent Sales</h2>
                                </div>

                                <div className="reports-table-wrapper">

                                    <table className="reports-table">

                                        <thead>
                                            <tr>
                                                <th>Receipt</th>
                                                <th>Amount</th>
                                                <th>Date</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {recentSales.length > 0 ? (
                                                recentSales.map((sale, index) => (
                                                    <tr
                                                        key={
                                                            sale.sale_id ||
                                                            sale.receipt_number ||
                                                            index
                                                        }
                                                    >
                                                        <td>
                                                            {sale.receipt_number || "N/A"}
                                                        </td>

                                                        <td>
                                                            {formatCurrency(
                                                                sale.total_amount ||
                                                                sale.total ||
                                                                0
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                sale.sale_date ||
                                                                sale.created_at
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="3">
                                                        No recent sales found.
                                                    </td>
                                                </tr>
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            </div>

                            <div className="reports-table-card">

                                <div className="reports-table-heading">
                                    <h2>Recent Purchases</h2>
                                </div>

                                <div className="reports-table-wrapper">

                                    <table className="reports-table">

                                        <thead>
                                            <tr>
                                                <th>Purchase Number</th>
                                                <th>Amount</th>
                                                <th>Date</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {recentPurchases.length > 0 ? (
                                                recentPurchases.map((purchase, index) => (
                                                    <tr
                                                        key={
                                                            purchase.purchase_id ||
                                                            purchase.purchase_number ||
                                                            index
                                                        }
                                                    >
                                                        <td>
                                                            {purchase.purchase_number || "N/A"}
                                                        </td>

                                                        <td>
                                                            {formatCurrency(
                                                                purchase.total_amount ||
                                                                purchase.total ||
                                                                0
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                purchase.purchase_date ||
                                                                purchase.created_at
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="3">
                                                        No recent purchases found.
                                                    </td>
                                                </tr>
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            </div>

                        </div>

                    </section>

                </main>

            </div>

        </div>
    );
}

export default Reports;
