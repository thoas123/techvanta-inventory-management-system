
import { useEffect, useState } from "react";

import {
    Activity,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Clock,
    User,
    FileText,
    Filter,
    X
} from "lucide-react";

import api from "../../services/api";
import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";

import "../../styles/dashboard.css";
import "../../styles/activity-logs.css";

function ActivityLogs() {
    const [logs, setLogs] = useState([]);
    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(1);
    const limit = 20;

    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 0
    });

    // Filter form values
    const [filters, setFilters] = useState({
        search: "",
        user_id: "",
        action: "",
        entity_type: "",
        from: "",
        to: ""
    });

    // Filters currently applied to the API request
    const [appliedFilters, setAppliedFilters] = useState({
        search: "",
        user_id: "",
        action: "",
        entity_type: "",
        from: "",
        to: ""
    });

    // Load activity logs
    async function fetchLogs() {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/activity-logs", {
                params: {
                    page,
                    limit,
                    ...appliedFilters
                }
            });

            setLogs(response.data.data || []);
            setPagination(response.data.pagination);

        } catch (error) {
            setError(
                error.userMessage ||
                error.response?.data?.message ||
                "Failed to load activity logs."
            );
        } finally {
            setLoading(false);
        }
    }

    // Load users for the user filter
    async function fetchUsers() {
        try {
            const response = await api.get("/users", {
                params: {
                    page: 1,
                    limit: 100
                }
            });

            const result = response.data.data;

            setUsers(
                Array.isArray(result)
                    ? result
                    : result?.users || []
            );

        } catch (error) {
            console.error("Failed to load users for activity filters:", error);
        }
    }

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        fetchLogs();
    }, [page, appliedFilters]);

    // Update filter form values
    function handleFilterChange(e) {
        const { name, value } = e.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    // Apply filters
    function handleApplyFilters(e) {
        e.preventDefault();

        setPage(1);
        setAppliedFilters({ ...filters });
    }

    // Clear filters
    function handleClearFilters() {
        const emptyFilters = {
            search: "",
            user_id: "",
            action: "",
            entity_type: "",
            from: "",
            to: ""
        };

        setFilters(emptyFilters);
        setAppliedFilters(emptyFilters);
        setPage(1);
    }

    function formatDate(date) {
        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    function getActionClass(action = "") {
        if (action.includes("CREATED")) return "created";
        if (action.includes("UPDATED")) return "updated";
        if (action.includes("DELETED")) return "deleted";
        if (action.includes("CANCELLED")) return "cancelled";
        if (action.includes("LOGIN")) return "login";
        if (action.includes("SALE")) return "sale";
        if (action.includes("PURCHASE")) return "purchase";
        if (action.includes("STATUS")) return "status";
        if (action.includes("ROLE")) return "role";

        return "default";
    }

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <Header />

                <div className="activity-page">

                    {/* Page heading */}
                    <div className="activity-heading">
                        <div>
                            <h1>Activity Logs</h1>

                            <p>
                                Monitor user actions and activities
                                across the inventory system.
                            </p>
                        </div>

                        <button
                            className="activity-refresh-btn"
                            onClick={fetchLogs}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>
                    </div>

                    {/* Activity summary */}
                    <div className="activity-summary">
                        <div className="activity-summary-icon">
                            <Activity size={24} />
                        </div>

                        <div>
                            <span>Total Matching Activities</span>
                            <h2>{pagination.total}</h2>
                        </div>
                    </div>

                    {/* Advanced filters */}
                    <div className="activity-filters-container">

                        <div className="activity-filters-heading">
                            <div>
                                <Filter size={19} />

                                <div>
                                    <h2>Filter Activities</h2>
                                    <p>
                                        Search and narrow down system activities.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <form
                            className="activity-filters-form"
                            onSubmit={handleApplyFilters}
                        >

                            {/* Search */}
                            <div className="activity-filter-group activity-filter-search">
                                <label htmlFor="activity-search">
                                    Search activities
                                </label>

                                <div className="activity-search-input">
                                    <Search size={18} />

                                    <input
                                        id="activity-search"
                                        type="text"
                                        name="search"
                                        placeholder="Search users, actions, details..."
                                        value={filters.search}
                                        onChange={handleFilterChange}
                                    />
                                </div>
                            </div>

                            {/* User filter */}
                            <div className="activity-filter-group">
                                <label htmlFor="activity-user">
                                    User
                                </label>

                                <select
                                    id="activity-user"
                                    name="user_id"
                                    value={filters.user_id}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Users</option>

                                    {users.map((user) => (
                                        <option
                                            key={user.user_id}
                                            value={user.user_id}
                                        >
                                            {user.full_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Action filter */}
                            <div className="activity-filter-group">
                                <label htmlFor="activity-action">
                                    Action
                                </label>

                                <select
                                    id="activity-action"
                                    name="action"
                                    value={filters.action}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Actions</option>

                                    <option value="USER_REGISTERED">User Registered</option>
                                    <option value="USER_LOGIN">User Login</option>
                                    <option value="USER_CREATED">User Created</option>
                                    <option value="USER_UPDATED">User Updated</option>
                                    <option value="USER_ROLE_CHANGED">User Role Changed</option>
                                    <option value="USER_STATUS_CHANGED">User Status Changed</option>

                                    <option value="PRODUCT_CREATED">Product Created</option>
                                    <option value="PRODUCT_UPDATED">Product Updated</option>
                                    <option value="PRODUCT_ARCHIVED">Product Archived</option>

                                    <option value="CATEGORY_CREATED">Category Created</option>
                                    <option value="CATEGORY_UPDATED">Category Updated</option>
                                    <option value="CATEGORY_DELETED">Category Deleted</option>

                                    <option value="SUPPLIER_CREATED">Supplier Created</option>
                                    <option value="SUPPLIER_UPDATED">Supplier Updated</option>
                                    <option value="SUPPLIER_STATUS_CHANGED">Supplier Status Changed</option>

                                    <option value="PURCHASE_CREATED">Purchase Created</option>
                                    <option value="PURCHASE_CANCELLED">Purchase Cancelled</option>

                                    <option value="SALE_CREATED">Sale Created</option>
                                    <option value="SALE_CANCELLED">Sale Cancelled</option>

                                    <option value="STOCK_ADJUSTED">Stock Adjusted</option>
                                </select>
                            </div>

                            {/* Entity filter */}
                            <div className="activity-filter-group">
                                <label htmlFor="activity-entity">
                                    Entity Type
                                </label>

                                <select
                                    id="activity-entity"
                                    name="entity_type"
                                    value={filters.entity_type}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Entities</option>
                                    <option value="user">User</option>
                                    <option value="product">Product</option>
                                    <option value="category">Category</option>
                                    <option value="supplier">Supplier</option>
                                    <option value="purchase">Purchase</option>
                                    <option value="sale">Sale</option>
                                    <option value="stock_adjustment">Stock Adjustment</option>
                                </select>
                            </div>

                            {/* Start date */}
                            <div className="activity-filter-group">
                                <label htmlFor="activity-from">
                                    From Date
                                </label>

                                <input
                                    id="activity-from"
                                    type="date"
                                    name="from"
                                    value={filters.from}
                                    onChange={handleFilterChange}
                                />
                            </div>

                            {/* End date */}
                            <div className="activity-filter-group">
                                <label htmlFor="activity-to">
                                    To Date
                                </label>

                                <input
                                    id="activity-to"
                                    type="date"
                                    name="to"
                                    min={filters.from || undefined}
                                    value={filters.to}
                                    onChange={handleFilterChange}
                                />
                            </div>

                            {/* Filter buttons */}
                            <div className="activity-filter-actions">

                                <button
                                    type="submit"
                                    className="activity-apply-btn"
                                    disabled={loading}
                                >
                                    <Search size={17} />
                                    Apply Filters
                                </button>

                                <button
                                    type="button"
                                    className="activity-clear-btn"
                                    onClick={handleClearFilters}
                                >
                                    <X size={17} />
                                    Clear Filters
                                </button>

                            </div>

                        </form>
                    </div>

                    {/* Error message */}
                    {error && (
                        <div className="activity-error">
                            {error}
                        </div>
                    )}

                    {/* Activity table */}
                    <div className="activity-table-container">

                        <div className="activity-table-heading">
                            <div>
                                <h2>System Activities</h2>

                                <p>
                                    Showing {logs.length} records
                                    on this page
                                </p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="activity-loading">
                                Loading activity records...
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="activity-empty">
                                <FileText size={35} />

                                <h3>No activity records found</h3>

                                <p>
                                    Try changing your filters or clearing them.
                                </p>
                            </div>
                        ) : (
                            <div className="activity-table-scroll">

                                <table className="activity-table">

                                    <thead>
                                        <tr>
                                            <th>USER</th>
                                            <th>ACTION</th>
                                            <th>ENTITY</th>
                                            <th>DETAILS</th>
                                            <th>IP ADDRESS</th>
                                            <th>DATE & TIME</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {logs.map((log) => (
                                            <tr key={log.log_id}>

                                                <td>
                                                    <div className="activity-user">

                                                        <div className="activity-user-icon">
                                                            <User size={16} />
                                                        </div>

                                                        <div>
                                                            <strong>
                                                                {log.full_name || "Unknown User"}
                                                            </strong>

                                                            <small>
                                                                ID: {log.user_id || "N/A"}
                                                            </small>
                                                        </div>

                                                    </div>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`activity-action ${getActionClass(log.action)}`}
                                                    >
                                                        {log.action.replaceAll("_", " ")}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className="activity-entity">
                                                        {log.entity_type || "N/A"}

                                                        {log.entity_id
                                                            ? ` #${log.entity_id}`
                                                            : ""}
                                                    </span>
                                                </td>

                                                <td className="activity-details">
                                                    {log.details || "No additional details"}
                                                </td>

                                                <td>
                                                    {log.ip_address || "N/A"}
                                                </td>

                                                <td>
                                                    <div className="activity-date">
                                                        <Clock size={15} />

                                                        {formatDate(log.created_at)}
                                                    </div>
                                                </td>

                                            </tr>
                                        ))}
                                    </tbody>

                                </table>

                            </div>
                        )}

                        {/* Pagination */}
                        {!loading && pagination.totalPages > 0 && (
                            <div className="activity-pagination">

                                <span>
                                    Page {page} of {pagination.totalPages}
                                </span>

                                <div>

                                    <button
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                    >
                                        <ChevronLeft size={18} />
                                        Previous
                                    </button>

                                    <button
                                        onClick={() => setPage((p) =>
                                            Math.min(pagination.totalPages, p + 1)
                                        )}
                                        disabled={page >= pagination.totalPages}
                                    >
                                        Next
                                        <ChevronRight size={18} />
                                    </button>

                                </div>

                            </div>
                        )}

                    </div>

                </div>
            </main>
        </div>
    );
}

export default ActivityLogs;
