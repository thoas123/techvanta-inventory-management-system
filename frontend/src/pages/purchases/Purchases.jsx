
import { useEffect, useState } from "react";

import {
    Search,
    Plus,
    Eye,
    X,
    Package,
    Ban
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import PurchaseForm from "../../components/forms/PurchaseForm";

import "../../styles/purchases.css";

function Purchases() {
    const { user } = useAuth();

    const [purchases, setPurchases] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    const [selectedPurchase, setSelectedPurchase] = useState(null);
    const [purchaseDetails, setPurchaseDetails] = useState(null);

    const canManage =
        user?.role === "admin" ||
        user?.role === "inventory_manager";

    // =====================================
    // FETCH PURCHASES
    // =====================================

    async function fetchPurchases() {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/purchases", {
                params: {
                    search: search || undefined
                }
            });

            const result = response.data.data;

            setPurchases(
                Array.isArray(result)
                    ? result
                    : result?.purchases || []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load purchases."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchPurchases();
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    // =====================================
    // OPEN PURCHASE FORM
    // =====================================

    function openPurchaseForm() {
        setSelectedPurchase(null);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    // =====================================
    // CLOSE PURCHASE FORM
    // =====================================

    function closePurchaseForm() {
        if (saving) return;

        setShowForm(false);
        setSelectedPurchase(null);
    }

    // =====================================
    // CREATE PURCHASE
    // =====================================

    async function handleCreatePurchase(purchaseData) {
        try {
            setSaving(true);
            setError("");

            await api.post("/purchases", purchaseData);

            setShowForm(false);

            setSuccess("Purchase recorded successfully.");

            await fetchPurchases();
        } catch (err) {
            throw new Error(
                err.response?.data?.message ||
                "Failed to record purchase."
            );
        } finally {
            setSaving(false);
        }
    }

    // =====================================
    // VIEW PURCHASE DETAILS
    // =====================================

    async function viewPurchase(purchase) {
        try {
            setError("");
            setPurchaseDetails(null);
            setSelectedPurchase(purchase);
            setShowDetails(true);

            const response = await api.get(
                `/purchases/${purchase.purchase_id}`
            );

            setPurchaseDetails(response.data.data);
        } catch (err) {
            setShowDetails(false);

            setError(
                err.response?.data?.message ||
                "Failed to load purchase details."
            );
        }
    }

    // =====================================
    // CLOSE DETAILS
    // =====================================

    function closeDetails() {
        setShowDetails(false);
        setSelectedPurchase(null);
        setPurchaseDetails(null);
    }

    // =====================================
    // CANCEL PURCHASE
    // =====================================

    async function cancelPurchase(purchase) {
        const confirmed = window.confirm(
            `Are you sure you want to cancel purchase ${purchase.purchase_number}? This will reverse its stock quantities.`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.patch(
                `/purchases/${purchase.purchase_id}/cancel`
            );

            setSuccess("Purchase cancelled successfully.");

            await fetchPurchases();

            if (
                selectedPurchase?.purchase_id ===
                purchase.purchase_id
            ) {
                closeDetails();
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to cancel purchase."
            );
        }
    }

    // =====================================
    // FORMAT CURRENCY
    // =====================================

    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: "KES"
        }).format(Number(amount || 0));
    }

    // =====================================
    // FORMAT DATE
    // =====================================

    function formatDate(date) {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleDateString("en-KE");
    }

    // =====================================
    // RENDER
    // =====================================

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <div className="dashboard-main">

                <Header />

                <main className="dashboard-content purchases-page">

                    {/* PAGE HEADING */}

                    <div className="purchases-heading">

                        <div>
                            <h1>Purchase Management</h1>

                            <p>
                                Record stock purchases and manage supplier orders.
                            </p>
                        </div>

                        {canManage && (
                            <button
                                type="button"
                                className="purchase-add-button"
                                onClick={openPurchaseForm}
                            >
                                <Plus size={18} />
                                New Purchase
                            </button>
                        )}

                    </div>

                    {/* ALERTS */}

                    {error && (
                        <div className="purchase-alert error">
                            <span>{error}</span>

                            <button
                                type="button"
                                onClick={() => setError("")}
                            >
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="purchase-alert success">
                            <span>{success}</span>

                            <button
                                type="button"
                                onClick={() => setSuccess("")}
                            >
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {/* SUMMARY */}

                    <div className="purchase-summary">

                        <div className="purchase-summary-icon">
                            <Package size={25} />
                        </div>

                        <div>
                            <span>Purchases displayed</span>
                            <h2>{purchases.length}</h2>
                        </div>

                    </div>

                    {/* PURCHASE TABLE */}

                    <section className="purchase-card">

                        <div className="purchase-toolbar">

                            <div className="purchase-search">

                                <Search size={18} />

                                <input
                                    type="text"
                                    placeholder="Search purchase number..."
                                    value={search}
                                    onChange={event =>
                                        setSearch(event.target.value)
                                    }
                                />

                            </div>

                        </div>

                        {loading ? (
                            <p className="purchase-message">
                                Loading purchases...
                            </p>
                        ) : purchases.length === 0 ? (
                            <p className="purchase-message">
                                No purchase records found.
                            </p>
                        ) : (

                            <div className="purchase-table-wrapper">

                                <table className="purchase-table">

                                    <thead>
                                        <tr>
                                            <th>Purchase Number</th>
                                            <th>Supplier</th>
                                            <th>Date</th>
                                            <th>Total Amount</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {purchases.map(purchase => (

                                            <tr key={purchase.purchase_id}>

                                                <td>
                                                    <strong>
                                                        {purchase.purchase_number}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {purchase.supplier_name || "—"}
                                                </td>

                                                <td>
                                                    {formatDate(purchase.purchase_date)}
                                                </td>

                                                <td>
                                                    {formatCurrency(purchase.total_amount)}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`purchase-status ${purchase.status}`}
                                                    >
                                                        {purchase.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="purchase-actions">

                                                        <button
                                                            type="button"
                                                            title="View purchase"
                                                            onClick={() =>
                                                                viewPurchase(purchase)
                                                            }
                                                        >
                                                            <Eye size={17} />
                                                        </button>

                                                        {canManage &&
                                                            purchase.status === "completed" && (
                                                                <button
                                                                    type="button"
                                                                    title="Cancel purchase"
                                                                    onClick={() =>
                                                                        cancelPurchase(purchase)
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

                    </section>

                    {/* CREATE PURCHASE MODAL */}

                    {showForm && (
                        <div
                            className="purchase-modal-overlay"
                            onMouseDown={event => {
                                if (
                                    event.target === event.currentTarget &&
                                    !saving
                                ) {
                                    closePurchaseForm();
                                }
                            }}
                        >

                            <div className="purchase-modal purchase-form-modal">

                                <div className="purchase-modal-header">

                                    <h2>Record New Purchase</h2>

                                    <button
                                        type="button"
                                        onClick={closePurchaseForm}
                                        disabled={saving}
                                        aria-label="Close purchase form"
                                    >
                                        <X size={20} />
                                    </button>

                                </div>

                                <PurchaseForm
                                    onSubmit={handleCreatePurchase}
                                    onCancel={closePurchaseForm}
                                    saving={saving}
                                />

                            </div>

                        </div>
                    )}

                    {/* PURCHASE DETAILS MODAL */}

                    {showDetails && (
                        <div className="purchase-modal-overlay">

                            <div className="purchase-modal purchase-details-modal">

                                <div className="purchase-modal-header">

                                    <div>
                                        <h2>Purchase Details</h2>

                                        <p>
                                            {selectedPurchase?.purchase_number}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={closeDetails}
                                        aria-label="Close purchase details"
                                    >
                                        <X size={20} />
                                    </button>

                                </div>

                                {!purchaseDetails ? (

                                    <p className="purchase-message">
                                        Loading purchase details...
                                    </p>

                                ) : (

                                    <>

                                        <div className="purchase-detail-grid">

                                            <div>
                                                <span>Supplier</span>

                                                <strong>
                                                    {purchaseDetails.supplier_name || "—"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Purchase Date</span>

                                                <strong>
                                                    {formatDate(purchaseDetails.purchase_date)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Recorded By</span>

                                                <strong>
                                                    {purchaseDetails.full_name || "—"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Status</span>

                                                <strong>
                                                    {purchaseDetails.status}
                                                </strong>
                                            </div>

                                        </div>

                                        <div className="purchase-table-wrapper">

                                            <table className="purchase-table">

                                                <thead>
                                                    <tr>
                                                        <th>Product</th>
                                                        <th>Quantity</th>
                                                        <th>Unit Cost</th>
                                                        <th>Subtotal</th>
                                                    </tr>
                                                </thead>

                                                <tbody>

                                                    {(purchaseDetails.items || []).map(item => (

                                                        <tr key={item.purchase_item_id}>

                                                            <td>
                                                                {item.product_name}
                                                            </td>

                                                            <td>
                                                                {item.quantity}
                                                            </td>

                                                            <td>
                                                                {formatCurrency(item.unit_cost)}
                                                            </td>

                                                            <td>
                                                                {formatCurrency(item.subtotal)}
                                                            </td>

                                                        </tr>

                                                    ))}

                                                </tbody>

                                            </table>

                                        </div>

                                        <div className="purchase-detail-total">

                                            <span>Total Amount</span>

                                            <strong>
                                                {formatCurrency(
                                                    purchaseDetails.total_amount
                                                )}
                                            </strong>

                                        </div>

                                    </>

                                )}

                            </div>

                        </div>
                    )}

                </main>

            </div>

        </div>
    );
}

export default Purchases;
