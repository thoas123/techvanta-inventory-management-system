
import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    Eye,
    X,
    Ban,
    Receipt,
    ShoppingCart
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import SaleForm from "../../components/forms/SaleForm";

import "../../styles/sales.css";

function Sales() {
    const { user } = useAuth();

    const [sales, setSales] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    const [selectedSale, setSelectedSale] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const role = user?.role;

    const canManageSales = [
        "admin",
        "inventory_manager"
    ].includes(role);

    // =====================================
    // FETCH SALES
    // =====================================

    async function fetchSales() {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/sales", {
                params: {
                    search
                }
            });

            const result = response.data.data;

            const salesList = Array.isArray(result)
                ? result
                : result?.sales || [];

            setSales(salesList);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load sales."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const delay = setTimeout(() => {
            fetchSales();
        }, 300);

        return () => clearTimeout(delay);
    }, [search]);

    // =====================================
    // OPEN NEW SALE FORM
    // =====================================

    function openSaleForm() {
        setError("");
        setSuccess("");
        setShowForm(true);
    }

    function closeSaleForm() {
        if (saving) return;

        setShowForm(false);
    }

    // =====================================
    // CREATE SALE
    // =====================================

    async function handleCreateSale(saleData) {
        try {
            setSaving(true);
            setError("");

            const response = await api.post(
                "/sales",
                saleData
            );

            setSuccess(
                response.data.message ||
                "Sale completed successfully."
            );

            setShowForm(false);

            await fetchSales();

        } catch (err) {
            throw new Error(
                err.response?.data?.message ||
                "Failed to complete sale."
            );
        } finally {
            setSaving(false);
        }
    }

    // =====================================
    // VIEW SALE DETAILS
    // =====================================

    async function viewSaleDetails(saleId) {
        try {
            setError("");

            const response = await api.get(
                `/sales/${saleId}`
            );

            setSelectedSale(response.data.data);
            setShowDetails(true);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load sale details."
            );
        }
    }

    // =====================================
    // CANCEL SALE
    // =====================================

    async function cancelSale(saleId) {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this sale? Stock will be restored."
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.patch(
                `/sales/${saleId}/cancel`
            );

            setSuccess(
                "Sale cancelled successfully. Stock has been restored."
            );

            if (showDetails) {
                setShowDetails(false);
                setSelectedSale(null);
            }

            await fetchSales();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to cancel sale."
            );
        }
    }

    // =====================================
    // FORMAT CURRENCY
    // =====================================

    function formatCurrency(amount) {
        return `KES ${Number(amount || 0).toLocaleString(
            "en-KE",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    }

    // =====================================
    // FORMAT DATE
    // =====================================

    function formatDate(date) {
        if (!date) return "-";

        return new Date(date).toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    // =====================================
    // PAGE
    // =====================================

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <div className="dashboard-main">

                <Header />

                <main className="dashboard-content sales-page">

                    {/* PAGE HEADER */}

                    <div className="sales-page-header">

                        <div>
                            <h1>Sales Management</h1>

                            <p>
                                Record sales, view transactions and manage receipts.
                            </p>
                        </div>

                        <button
                            className="sales-add-button"
                            onClick={openSaleForm}
                        >
                            <Plus size={18} />
                            New Sale
                        </button>

                    </div>

                    {/* ALERTS */}

                    {error && (
                        <div className="sales-alert sales-alert-error">
                            {error}

                            <button onClick={() => setError("")}>
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="sales-alert sales-alert-success">
                            {success}

                            <button onClick={() => setSuccess("")}>
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {/* SUMMARY */}

                    <div className="sales-summary-card">

                        <div className="sales-summary-icon">
                            <Receipt size={25} />
                        </div>

                        <div>
                            <span>Total Transactions Loaded</span>

                            <h2>{sales.length}</h2>
                        </div>

                    </div>

                    {/* SEARCH */}

                    <div className="sales-toolbar">

                        <div className="sales-search-box">

                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search receipt number..."
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                            />

                        </div>

                        <button
                            className="sales-refresh-button"
                            onClick={fetchSales}
                        >
                            Refresh
                        </button>

                    </div>

                    {/* SALES TABLE */}

                    <div className="sales-table-card">

                        <div className="sales-table-header">
                            <h2>Sales History</h2>

                            <span>
                                {sales.length} transactions
                            </span>
                        </div>

                        {loading ? (

                            <div className="sales-loading">
                                Loading sales...
                            </div>

                        ) : sales.length === 0 ? (

                            <div className="sales-empty">
                                <ShoppingCart size={42} />

                                <h3>No sales found</h3>

                                <p>
                                    Record your first sale to see it here.
                                </p>
                            </div>

                        ) : (

                            <div className="sales-table-wrapper">

                                <table className="sales-table">

                                    <thead>
                                        <tr>
                                            <th>Receipt Number</th>
                                            <th>Cashier</th>
                                            <th>Date</th>
                                            <th>Payment</th>
                                            <th>Total Amount</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {sales.map(sale => (

                                            <tr key={sale.sale_id}>

                                                <td className="sales-receipt-number">
                                                    {sale.receipt_number}
                                                </td>

                                                <td>
                                                    {sale.cashier_name ||
                                                        sale.full_name ||
                                                        sale.user_name ||
                                                        "User"}
                                                </td>

                                                <td>
                                                    {formatDate(sale.sale_date)}
                                                </td>

                                                <td>
                                                    <span className="sales-payment-badge">
                                                        {sale.payment_method?.toUpperCase()}
                                                    </span>
                                                </td>

                                                <td className="sales-amount">
                                                    {formatCurrency(
                                                        sale.total_amount
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`sales-status-badge ${
                                                            sale.status === "completed"
                                                                ? "completed"
                                                                : "cancelled"
                                                        }`}
                                                    >
                                                        {sale.status}
                                                    </span>
                                                </td>

                                                <td>

                                                    <div className="sales-action-buttons">

                                                        <button
                                                            title="View details"
                                                            className="sales-view-button"
                                                            onClick={() =>
                                                                viewSaleDetails(
                                                                    sale.sale_id
                                                                )
                                                            }
                                                        >
                                                            <Eye size={17} />
                                                        </button>

                                                        {canManageSales &&
                                                            sale.status === "completed" && (

                                                            <button
                                                                title="Cancel sale"
                                                                className="sales-cancel-icon-button"
                                                                onClick={() =>
                                                                    cancelSale(
                                                                        sale.sale_id
                                                                    )
                                                                }
                                                            >
                                                                <Ban size={17} />
                                                            </button>
                                                        )}

                                                    </div>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>

                </main>

            </div>

            {/* NEW SALE MODAL */}

            {showForm && (

                <div className="sales-modal-overlay">

                    <div className="sales-modal">

                        <div className="sales-modal-header">

                            <div>
                                <h2>Record New Sale</h2>

                                <p>
                                    Add products and complete the transaction.
                                </p>
                            </div>

                            <button
                                onClick={closeSaleForm}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <SaleForm
                            onSubmit={handleCreateSale}
                            onCancel={closeSaleForm}
                            saving={saving}
                        />

                    </div>

                </div>

            )}

            {/* SALE DETAILS MODAL */}

            {showDetails && selectedSale && (

                <div className="sales-modal-overlay">

                    <div className="sales-modal sales-details-modal">

                        <div className="sales-modal-header">

                            <div>
                                <h2>Sale Receipt</h2>

                                <p>
                                    {selectedSale.receipt_number}
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setShowDetails(false);
                                    setSelectedSale(null);
                                }}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <div className="sales-receipt-content">

                            <div className="sales-receipt-info">

                                <div>
                                    <span>Receipt Number</span>
                                    <strong>
                                        {selectedSale.receipt_number}
                                    </strong>
                                </div>

                                <div>
                                    <span>Cashier</span>
                                    <strong>
                                        {selectedSale.cashier_name ||
                                            selectedSale.full_name ||
                                            selectedSale.user_name ||
                                            "User"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Date</span>
                                    <strong>
                                        {formatDate(selectedSale.sale_date)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Payment Method</span>
                                    <strong>
                                        {selectedSale.payment_method?.toUpperCase()}
                                    </strong>
                                </div>

                                <div>
                                    <span>Status</span>
                                    <strong>
                                        {selectedSale.status}
                                    </strong>
                                </div>

                            </div>

                            <h3>Purchased Products</h3>

                            <div className="sales-table-wrapper">

                                <table className="sales-table">

                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Quantity</th>
                                            <th>Unit Price</th>
                                            <th>Subtotal</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {(selectedSale.items || []).map(
                                            (item, index) => (

                                                <tr key={item.sale_item_id || index}>

                                                    <td>
                                                        {item.product_name}
                                                    </td>

                                                    <td>
                                                        {item.quantity}
                                                    </td>

                                                    <td>
                                                        {formatCurrency(
                                                            item.unit_price
                                                        )}
                                                    </td>

                                                    <td>
                                                        {formatCurrency(
                                                            item.subtotal
                                                        )}
                                                    </td>

                                                </tr>

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                            <div className="sales-receipt-total">

                                <span>Total Amount</span>

                                <strong>
                                    {formatCurrency(
                                        selectedSale.total_amount
                                    )}
                                </strong>

                            </div>

                            {selectedSale.notes && (
                                <p className="sales-receipt-notes">
                                    <strong>Notes:</strong> {selectedSale.notes}
                                </p>
                            )}

                            <div className="sales-receipt-actions">

                                <button
                                    type="button"
                                    className="sales-print-button"
                                    onClick={() => window.print()}
                                >
                                    Print Receipt
                                </button>

                                {canManageSales &&
                                    selectedSale.status === "completed" && (

                                    <button
                                        type="button"
                                        className="sales-cancel-sale-button"
                                        onClick={() =>
                                            cancelSale(
                                                selectedSale.sale_id
                                            )
                                        }
                                    >
                                        Cancel Sale
                                    </button>
                                )}

                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Sales;
