
import { useEffect, useState } from "react";

import {
    Package,
    Truck,
    ShoppingCart,
    Wallet,
    AlertTriangle,
    Users,
    Receipt
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";

import StatCard from "../../components/dashboard/StatCard";
import SalesChart from "../../components/dashboard/SalesChart";
import RecentSales from "../../components/dashboard/RecentSales";
import LowStock from "../../components/dashboard/LowStock";

import "../../styles/dashboard.css";

function Dashboard() {
    const { user } = useAuth();

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [summary, setSummary] = useState({});
    const [salesData, setSalesData] = useState([]);
    const [recentSales, setRecentSales] = useState([]);
    const [lowStock, setLowStock] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const role = user?.role;

    const isAdmin = role === "admin";
    const isManager = role === "inventory_manager";
    const isCashier = role === "cashier";

    const isManagement = isAdmin || isManager;

    useEffect(() => {
        if (!role) return;

        let cancelled = false;

        async function fetchDashboardData() {
            setLoading(true);
            setError("");

            try {
                if (isCashier) {
                    const [
                        summaryResponse,
                        salesResponse
                    ] = await Promise.all([
                        api.get("/dashboard/cashier-summary"),
                        api.get("/dashboard/my-sales?period=7days")
                    ]);

                    if (cancelled) return;

                    const cashierSummary =
                        summaryResponse.data.data || {};

                    setSummary(cashierSummary);

                    setRecentSales(
                        cashierSummary.recent_sales || []
                    );

                    setSalesData(
                        salesResponse.data.data || []
                    );

                    setLowStock([]);
                }

                if (isManagement) {
                    const [
                        summaryResponse,
                        salesResponse,
                        recentSalesResponse,
                        lowStockResponse
                    ] = await Promise.all([
                        api.get("/dashboard/summary"),
                        api.get("/dashboard/sales-summary?period=7days"),
                        api.get("/dashboard/recent-sales"),
                        api.get("/dashboard/low-stock")
                    ]);

                    if (cancelled) return;

                    setSummary(
                        summaryResponse.data.data || {}
                    );

                    setSalesData(
                        salesResponse.data.data || []
                    );

                    setRecentSales(
                        recentSalesResponse.data.data || []
                    );

                    setLowStock(
                        lowStockResponse.data.data || []
                    );
                }

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load dashboard information."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchDashboardData();

        return () => {
            cancelled = true;
        };

    }, [role, isCashier, isManagement]);

    function formatCurrency(value) {
        return `KSh ${Number(value || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }

    return (
        <div className="dashboard-layout">

            <Sidebar
                isOpen={sidebarOpen}
                closeSidebar={() => setSidebarOpen(false)}
            />

            <main className="dashboard-main">

                <Header
                    onMenuClick={() => setSidebarOpen(true)}
                />

                <div className="dashboard-content">

                    <div className="page-heading">
                        <div>
                            <h1>
                                {isCashier
                                    ? "My Dashboard"
                                    : "Dashboard Overview"}
                            </h1>

                            <p>
                                Welcome back, {user?.full_name}.
                                {isCashier
                                    ? " Here is your personal sales performance."
                                    : " Here's what's happening in your business."}
                            </p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="dashboard-panel">
                            Loading dashboard information...
                        </div>
                    ) : error ? (
                        <div className="dashboard-error">
                            {error}
                        </div>
                    ) : isCashier ? (

                        <>
                            <div className="stats-grid">

                                <StatCard
                                    title="Today's Transactions"
                                    value={summary.today_sales_count ?? 0}
                                    description="Your completed sales today"
                                    icon={Receipt}
                                    color="blue"
                                />

                                <StatCard
                                    title="Today's Revenue"
                                    value={formatCurrency(
                                        summary.today_sales_amount
                                    )}
                                    description="Your sales today"
                                    icon={ShoppingCart}
                                    color="green"
                                />

                                <StatCard
                                    title="Monthly Revenue"
                                    value={formatCurrency(
                                        summary.monthly_sales_amount
                                    )}
                                    description="Your completed sales this month"
                                    icon={Wallet}
                                    color="purple"
                                />

                                <StatCard
                                    title="Total Transactions"
                                    value={summary.total_completed_sales ?? 0}
                                    description="All your completed sales"
                                    icon={Package}
                                    color="orange"
                                />

                            </div>

                            <div className="dashboard-chart-grid cashier-chart-grid">
                                <SalesChart data={salesData} />
                            </div>

                            <RecentSales sales={recentSales} />
                        </>

                    ) : isManagement ? (

                        <>
                            <div className="stats-grid">

                                <StatCard
                                    title="Total Products"
                                    value={summary.total_products ?? 0}
                                    description="Active products"
                                    icon={Package}
                                    color="blue"
                                />

                                <StatCard
                                    title="Total Suppliers"
                                    value={summary.total_suppliers ?? 0}
                                    description="Active suppliers"
                                    icon={Truck}
                                    color="purple"
                                />

                                <StatCard
                                    title="Today's Sales"
                                    value={formatCurrency(
                                        summary.today_sales_amount
                                    )}
                                    description={`${summary.today_sales_count || 0} transactions today`}
                                    icon={ShoppingCart}
                                    color="green"
                                />

                                <StatCard
                                    title="Inventory Value"
                                    value={formatCurrency(
                                        summary.inventory_value
                                    )}
                                    description="Based on product cost prices"
                                    icon={Wallet}
                                    color="orange"
                                />

                                <StatCard
                                    title="Low Stock Products"
                                    value={
                                        summary.low_stock_products ??
                                        summary.low_stock_count ??
                                        0
                                    }
                                    description="Products needing attention"
                                    icon={AlertTriangle}
                                    color="red"
                                />

                                {isAdmin && (
                                    <StatCard
                                        title="System Users"
                                        value={summary.total_users ?? 0}
                                        description="Active user accounts"
                                        icon={Users}
                                        color="blue"
                                    />
                                )}

                            </div>

                            <div className="dashboard-chart-grid">

                                <SalesChart data={salesData} />

                                <LowStock products={lowStock} />

                            </div>

                            <RecentSales sales={recentSales} />
                        </>

                    ) : (
                        <div className="dashboard-panel">
                            Your account does not have access to this dashboard.
                        </div>
                    )}

                </div>

            </main>

        </div>
    );
}

export default Dashboard;
