
import { useEffect, useState } from "react";
import { Search, Plus, Edit, Power, Eye, X, Truck } from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";

import SupplierForm from "../../components/forms/SupplierForm";

import "../../styles/suppliers.css";

function Suppliers() {
    const { user } = useAuth();

    const [suppliers, setSuppliers] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [saving, setSaving] = useState(false);

    const [showHistory, setShowHistory] = useState(false);
    const [purchaseHistory, setPurchaseHistory] = useState([]);
    const [historySupplier, setHistorySupplier] = useState(null);
    const [historyLoading, setHistoryLoading] = useState(false);

    const canManage =
        user?.role === "admin" ||
        user?.role === "inventory_manager";

    // Fetch suppliers
    const fetchSuppliers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/suppliers", {
                params: {
                    search: search || undefined,
                    status: status || undefined
                }
            });

            setSuppliers(response.data.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load suppliers."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSuppliers();
    }, [search, status]);

    // Open add form
    const openAddForm = () => {
        setSelectedSupplier(null);
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    // Open edit form
    const openEditForm = (supplier) => {
        setSelectedSupplier(supplier);
        setShowForm(true);
        setError("");
        setSuccess("");
    };

    // Close form
    const closeForm = () => {
        if (!saving) {
            setShowForm(false);
            setSelectedSupplier(null);
        }
    };

    // Save supplier
    const handleSaveSupplier = async (supplierData) => {
        try {
            setSaving(true);
            setError("");

            if (selectedSupplier) {
                await api.put(
                    `/suppliers/${selectedSupplier.supplier_id}`,
                    supplierData
                );

                setSuccess("Supplier updated successfully.");
            } else {
                await api.post("/suppliers", supplierData);

                setSuccess("Supplier created successfully.");
            }

            setShowForm(false);
            setSelectedSupplier(null);

            await fetchSuppliers();
        } catch (err) {
            throw new Error(
                err.response?.data?.message ||
                "Unable to save supplier."
            );
        } finally {
            setSaving(false);
        }
    };

    // Activate or deactivate supplier
    const toggleSupplierStatus = async (supplier) => {
        const newStatus =
            supplier.status === "active" ? "inactive" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus === "active" ? "activate" : "deactivate"} ${supplier.supplier_name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.patch(
                `/suppliers/${supplier.supplier_id}/status`,
                { status: newStatus }
            );

            setSuccess(
                `Supplier ${newStatus === "active" ? "activated" : "deactivated"} successfully.`
            );

            await fetchSuppliers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update supplier status."
            );
        }
    };

    // View purchase history
    const viewPurchaseHistory = async (supplier) => {
        try {
            setHistorySupplier(supplier);
            setPurchaseHistory([]);
            setShowHistory(true);
            setHistoryLoading(true);

            const response = await api.get(
                `/suppliers/${supplier.supplier_id}/purchases`
            );

            setPurchaseHistory(response.data.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load purchase history."
            );
        } finally {
            setHistoryLoading(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString();
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: "KES"
        }).format(Number(amount || 0));
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Header />

                <main className="dashboard-content suppliers-page">

                    <div className="suppliers-heading">
                        <div>
                            <h1>Supplier Management</h1>
                            <p>
                                Manage suppliers and monitor their
                                purchase records.
                            </p>
                        </div>

                        {canManage && (
                            <button
                                className="supplier-add-button"
                                onClick={openAddForm}
                            >
                                <Plus size={18} />
                                Add Supplier
                            </button>
                        )}
                    </div>

                    {error && (
                        <div className="supplier-alert error">
                            {error}
                            <button onClick={() => setError("")}>
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="supplier-alert success">
                            {success}
                            <button onClick={() => setSuccess("")}>
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    <div className="supplier-summary">
                        <div className="supplier-summary-icon">
                            <Truck size={25} />
                        </div>

                        <div>
                            <span>Total suppliers displayed</span>
                            <h2>{suppliers.length}</h2>
                        </div>
                    </div>

                    <section className="supplier-card">

                        <div className="supplier-toolbar">
                            <div className="supplier-search">
                                <Search size={18} />

                                <input
                                    type="text"
                                    placeholder="Search suppliers..."
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(e.target.value)
                                    }
                                />
                            </div>

                            <select
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value)
                                }
                            >
                                <option value="">All statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>

                        {loading ? (
                            <p className="supplier-message">
                                Loading suppliers...
                            </p>
                        ) : suppliers.length === 0 ? (
                            <p className="supplier-message">
                                No suppliers found.
                            </p>
                        ) : (
                            <div className="supplier-table-wrapper">
                                <table className="supplier-table">
                                    <thead>
                                        <tr>
                                            <th>Supplier</th>
                                            <th>Contact Person</th>
                                            <th>Phone</th>
                                            <th>Email</th>
                                            <th>Purchases</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {suppliers.map((supplier) => (
                                            <tr key={supplier.supplier_id}>
                                                <td>
                                                    <strong>
                                                        {supplier.supplier_name}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {supplier.contact_person || "—"}
                                                </td>

                                                <td>
                                                    {supplier.phone || "—"}
                                                </td>

                                                <td>
                                                    {supplier.email || "—"}
                                                </td>

                                                <td>
                                                    {supplier.purchase_count || 0}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`supplier-status ${supplier.status}`}
                                                    >
                                                        {supplier.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="supplier-actions">

                                                        <button
                                                            title="View purchase history"
                                                            onClick={() =>
                                                                viewPurchaseHistory(supplier)
                                                            }
                                                        >
                                                            <Eye size={17} />
                                                        </button>

                                                        {canManage && (
                                                            <>
                                                                <button
                                                                    title="Edit supplier"
                                                                    onClick={() =>
                                                                        openEditForm(supplier)
                                                                    }
                                                                >
                                                                    <Edit size={17} />
                                                                </button>

                                                                <button
                                                                    title={
                                                                        supplier.status === "active"
                                                                            ? "Deactivate supplier"
                                                                            : "Activate supplier"
                                                                    }
                                                                    onClick={() =>
                                                                        toggleSupplierStatus(supplier)
                                                                    }
                                                                >
                                                                    <Power size={17} />
                                                                </button>
                                                            </>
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

                    {/* Add/Edit Supplier Modal */}
                    {showForm && (
                        <div className="supplier-modal-overlay">
                            <div className="supplier-modal">

                                <div className="supplier-modal-header">
                                    <h2>
                                        {selectedSupplier
                                            ? "Edit Supplier"
                                            : "Add New Supplier"}
                                    </h2>

                                    <button onClick={closeForm}>
                                        <X size={20} />
                                    </button>
                                </div>

                                <SupplierForm
                                    supplier={selectedSupplier}
                                    onSubmit={handleSaveSupplier}
                                    onCancel={closeForm}
                                    saving={saving}
                                />

                            </div>
                        </div>
                    )}

                    {/* Purchase History Modal */}
                    {showHistory && (
                        <div className="supplier-modal-overlay">
                            <div className="supplier-modal history-modal">

                                <div className="supplier-modal-header">
                                    <div>
                                        <h2>Purchase History</h2>
                                        <p>
                                            {historySupplier?.supplier_name}
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => setShowHistory(false)}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {historyLoading ? (
                                    <p className="supplier-message">
                                        Loading purchase history...
                                    </p>
                                ) : purchaseHistory.length === 0 ? (
                                    <p className="supplier-message">
                                        No purchase records found.
                                    </p>
                                ) : (
                                    <div className="supplier-table-wrapper">
                                        <table className="supplier-table">
                                            <thead>
                                                <tr>
                                                    <th>Purchase Number</th>
                                                    <th>Date</th>
                                                    <th>Total Amount</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {purchaseHistory.map((purchase) => (
                                                    <tr key={purchase.purchase_id}>
                                                        <td>
                                                            {purchase.purchase_number}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                purchase.purchase_date
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatCurrency(
                                                                purchase.total_amount
                                                            )}
                                                        </td>

                                                        <td>
                                                            {purchase.status}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                            </div>
                        </div>
                    )}

                </main>
            </div>
        </div>
    );
}

export default Suppliers;
