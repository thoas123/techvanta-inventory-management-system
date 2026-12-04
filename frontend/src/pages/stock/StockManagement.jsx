
import { useCallback, useEffect, useState } from "react";
import {
    Boxes,
    Package,
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    RefreshCw,
    Plus,
    X,
    Search
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import StockAdjustmentForm from "../../components/forms/StockAdjustmentForm";

import "../../styles/stock.css";

function StockManagement() {
    const { user } = useAuth();

    const [movements, setMovements] = useState([]);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [products, setProducts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showAdjustment, setShowAdjustment] = useState(false);

    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("movements");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const role = user?.role;
    const canAdjustStock = ["admin", "inventory_manager"].includes(role);

    const fetchStockData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [movementResponse, lowStockResponse, productResponse] =
                await Promise.all([
                    api.get("/stock/movements"),
                    api.get("/stock/low-stock"),
                    api.get("/products", {
                        params: {
                            status: "active",
                            limit: 100
                        }
                    })
                ]);

            const movementData = movementResponse.data.data;
            const lowStockData = lowStockResponse.data.data;
            const productData = productResponse.data.data;

            setMovements(
                Array.isArray(movementData)
                    ? movementData
                    : movementData?.movements || []
            );

            setLowStockProducts(
                Array.isArray(lowStockData)
                    ? lowStockData
                    : lowStockData?.products || []
            );

            setProducts(
                Array.isArray(productData)
                    ? productData
                    : productData?.products || []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load stock information."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStockData();
    }, [fetchStockData]);

    async function handleAdjustment(formData) {
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                "/stock/adjustments",
                formData
            );

            setSuccess(
                response.data.message ||
                "Stock adjustment recorded successfully."
            );

            setShowAdjustment(false);

            await fetchStockData();
        } catch (err) {
            throw new Error(
                err.response?.data?.message ||
                "Failed to record stock adjustment."
            );
        } finally {
            setSaving(false);
        }
    }

    const totalProducts = products.length;

    const totalUnits = products.reduce(
        (total, product) =>
            total + Number(product.quantity_on_hand || 0),
        0
    );

    const lowStockCount = lowStockProducts.length;

    const filteredMovements = movements.filter(movement => {
        const searchText = search.toLowerCase();

        return (
            String(movement.product_name || "")
                .toLowerCase()
                .includes(searchText) ||
            String(movement.sku || "")
                .toLowerCase()
                .includes(searchText) ||
            String(movement.reference_number || "")
                .toLowerCase()
                .includes(searchText) ||
            String(movement.movement_type || "")
                .toLowerCase()
                .includes(searchText)
        );
    });

    const filteredLowStock = lowStockProducts.filter(product => {
        const searchText = search.toLowerCase();

        return (
            String(product.product_name || "")
                .toLowerCase()
                .includes(searchText) ||
            String(product.sku || "")
                .toLowerCase()
                .includes(searchText)
        );
    });

    function formatDate(date) {
        if (!date) return "N/A";

        return new Date(date).toLocaleString();
    }

    function getMovementLabel(type) {
        const labels = {
            purchase: "Purchase",
            sale: "Sale",
            adjustment: "Adjustment",
            return: "Return"
        };

        return labels[type] || type || "Unknown";
    }

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Header />

                <main className="dashboard-content stock-page">

                    <div className="stock-page-heading">
                        <div>
                            <h1>Stock Management</h1>
                            <p>
                                Monitor inventory levels and manage stock movements.
                            </p>
                        </div>

                        <div className="stock-heading-actions">
                            <button
                                className="stock-refresh-button"
                                onClick={fetchStockData}
                                disabled={loading}
                            >
                                <RefreshCw size={17} />
                                Refresh
                            </button>

                            {canAdjustStock && (
                                <button
                                    className="stock-add-button"
                                    onClick={() => {
                                        setError("");
                                        setSuccess("");
                                        setShowAdjustment(true);
                                    }}
                                >
                                    <Plus size={18} />
                                    Adjust Stock
                                </button>
                            )}
                        </div>
                    </div>

                    {error && (
                        <div className="stock-alert stock-alert-error">
                            {error}
                            <button onClick={() => setError("")}>
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="stock-alert stock-alert-success">
                            {success}
                            <button onClick={() => setSuccess("")}>
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    <section className="stock-stat-grid">

                        <div className="stock-stat-card">
                            <div className="stock-stat-icon blue">
                                <Package size={23} />
                            </div>

                            <div>
                                <span>Active Products</span>
                                <h2>{totalProducts}</h2>
                            </div>
                        </div>

                        <div className="stock-stat-card">
                            <div className="stock-stat-icon purple">
                                <Boxes size={23} />
                            </div>

                            <div>
                                <span>Total Units in Stock</span>
                                <h2>{totalUnits.toLocaleString()}</h2>
                            </div>
                        </div>

                        <div className="stock-stat-card">
                            <div className="stock-stat-icon orange">
                                <AlertTriangle size={23} />
                            </div>

                            <div>
                                <span>Low Stock Products</span>
                                <h2>{lowStockCount}</h2>
                            </div>
                        </div>

                        <div className="stock-stat-card">
                            <div className="stock-stat-icon green">
                                <ArrowDownToLine size={23} />
                            </div>

                            <div>
                                <span>Stock Movements</span>
                                <h2>{movements.length}</h2>
                            </div>
                        </div>

                    </section>

                    <section className="stock-content-card">

                        <div className="stock-toolbar">
                            <div className="stock-tabs">
                                <button
                                    className={
                                        activeTab === "movements"
                                            ? "stock-tab active"
                                            : "stock-tab"
                                    }
                                    onClick={() => setActiveTab("movements")}
                                >
                                    Stock Movements
                                </button>

                                <button
                                    className={
                                        activeTab === "low-stock"
                                            ? "stock-tab active"
                                            : "stock-tab"
                                    }
                                    onClick={() => setActiveTab("low-stock")}
                                >
                                    Low Stock
                                    <span>{lowStockCount}</span>
                                </button>
                            </div>

                            <div className="stock-search">
                                <Search size={18} />

                                <input
                                    type="text"
                                    placeholder="Search stock..."
                                    value={search}
                                    onChange={event =>
                                        setSearch(event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        {loading ? (
                            <div className="stock-loading">
                                Loading stock information...
                            </div>
                        ) : activeTab === "movements" ? (

                            <div className="stock-table-wrapper">
                                <table className="stock-table">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Movement</th>
                                            <th>Direction</th>
                                            <th>Quantity</th>
                                            <th>Reference</th>
                                            <th>Date</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredMovements.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="stock-empty">
                                                    No stock movements found.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredMovements.map((movement, index) => (
                                                <tr key={movement.movement_id || index}>
                                                    <td>
                                                        <strong>
                                                            {movement.product_name || "Unknown product"}
                                                        </strong>
                                                        <small>
                                                            {movement.sku || "N/A"}
                                                        </small>
                                                    </td>

                                                    <td>
                                                        {getMovementLabel(movement.movement_type)}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={
                                                                movement.direction === "IN"
                                                                    ? "stock-direction-badge in"
                                                                    : "stock-direction-badge out"
                                                            }
                                                        >
                                                            {movement.direction === "IN" ? (
                                                                <ArrowDownToLine size={14} />
                                                            ) : (
                                                                <ArrowUpFromLine size={14} />
                                                            )}
                                                            {movement.direction || "N/A"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {movement.quantity}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {movement.reference_number || "Manual"}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            movement.movement_date
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                        ) : (

                            <div className="stock-table-wrapper">
                                <table className="stock-table">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>SKU</th>
                                            <th>Available Stock</th>
                                            <th>Reorder Level</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredLowStock.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="stock-empty">
                                                    No low-stock products found.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredLowStock.map(product => (
                                                <tr key={product.product_id}>
                                                    <td>
                                                        <strong>
                                                            {product.product_name}
                                                        </strong>
                                                    </td>

                                                    <td>{product.sku}</td>

                                                    <td>
                                                        <strong className="stock-warning-number">
                                                            {product.quantity_on_hand}
                                                        </strong>
                                                    </td>

                                                    <td>{product.reorder_level}</td>

                                                    <td>
                                                        <span className="stock-low-badge">
                                                            Low Stock
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                        )}

                    </section>

                    {showAdjustment && (
                        <div
                            className="stock-modal-overlay"
                            onMouseDown={event => {
                                if (event.target === event.currentTarget && !saving) {
                                    setShowAdjustment(false);
                                }
                            }}
                        >
                            <div className="stock-modal">
                                <div className="stock-modal-header">
                                    <div>
                                        <h2>Adjust Stock</h2>
                                        <p>
                                            Record a manual inventory adjustment.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setShowAdjustment(false)}
                                        disabled={saving}
                                        aria-label="Close adjustment form"
                                    >
                                        <X size={21} />
                                    </button>
                                </div>

                                <StockAdjustmentForm
                                    onSubmit={handleAdjustment}
                                    onCancel={() => setShowAdjustment(false)}
                                    saving={saving}
                                />
                            </div>
                        </div>
                    )}

                </main>
            </div>
        </div>
    );
}

export default StockManagement;
