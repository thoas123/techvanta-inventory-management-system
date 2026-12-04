
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Users as UsersIcon,
    UserPlus,
    Search,
    RefreshCw,
    ShieldCheck,
    UserCheck,
    UserX,
    Edit,
    Power,
    X
} from "lucide-react";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import UserForm from "../../components/forms/UserForm";
import api from "../../services/api";

import "../../styles/users.css";

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchUsers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/users");

            const payload = response.data?.data;
            setUsers(Array.isArray(payload) ? payload : []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load users. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                user.full_name?.toLowerCase().includes(searchText) ||
                user.email?.toLowerCase().includes(searchText);

            const matchesRole =
                !roleFilter || user.role === roleFilter;

            const matchesStatus =
                !statusFilter || user.status === statusFilter;

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, search, roleFilter, statusFilter]);

    const stats = useMemo(() => ({
        total: users.length,
        active: users.filter((user) => user.status === "active").length,
        inactive: users.filter((user) => user.status === "inactive").length,
        admins: users.filter((user) => user.role === "admin").length
    }), [users]);

    const handleCreateUser = async (formData) => {
        try {
            setSaving(true);

            await api.post("/users", formData);

            setShowForm(false);
            setSuccess("User created successfully.");

            await fetchUsers();

        } catch (err) {
            throw err;
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (user) => {
        const newStatus =
            user.status === "active" ? "inactive" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus === "active" ? "activate" : "deactivate"} ${user.full_name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.patch(`/users/${user.user_id}/status`, {
                status: newStatus
            });

            setSuccess(
                `${user.full_name} has been ${newStatus === "active" ? "activated" : "deactivated"}.`
            );

            await fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update user status."
            );
        }
    };

    const handleRoleChange = async (user, newRole) => {
        if (newRole === user.role) return;

        const confirmed = window.confirm(
            `Change ${user.full_name}'s role to ${formatRole(newRole)}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await api.patch(`/users/${user.user_id}/role`, {
                role: newRole
            });

            setSuccess("User role updated successfully.");

            await fetchUsers();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update user role."
            );

            await fetchUsers();
        }
    };

    function formatRole(role) {
        const roles = {
            admin: "Administrator",
            inventory_manager: "Inventory Manager",
            cashier: "Cashier"
        };

        return roles[role] || role;
    }

    function formatDate(date) {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleDateString("en-KE", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <Header />

                <div className="dashboard-content users-page">

                    <div className="users-page-header">
                        <div>
                            <h1>User Management</h1>
                            <p>
                                Manage system users, permissions and account access.
                            </p>
                        </div>

                        <div className="users-header-actions">
                            <button
                                className="users-refresh-btn"
                                onClick={fetchUsers}
                                disabled={loading}
                            >
                                <RefreshCw size={17} />
                                Refresh
                            </button>

                            <button
                                className="users-add-btn"
                                onClick={() => {
                                    setEditingUser(null);
                                    setShowForm(true);
                                }}
                            >
                                <UserPlus size={18} />
                                Add User
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="users-alert users-alert-error">
                            <span>{error}</span>
                            <button onClick={() => setError("")}>
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="users-alert users-alert-success">
                            <span>{success}</span>
                            <button onClick={() => setSuccess("")}>
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    <div className="users-stats-grid">

                        <div className="users-stat-card">
                            <div className="users-stat-icon total">
                                <UsersIcon size={22} />
                            </div>
                            <div>
                                <p>Total Users</p>
                                <h2>{stats.total}</h2>
                            </div>
                        </div>

                        <div className="users-stat-card">
                            <div className="users-stat-icon active">
                                <UserCheck size={22} />
                            </div>
                            <div>
                                <p>Active Users</p>
                                <h2>{stats.active}</h2>
                            </div>
                        </div>

                        <div className="users-stat-card">
                            <div className="users-stat-icon inactive">
                                <UserX size={22} />
                            </div>
                            <div>
                                <p>Inactive Users</p>
                                <h2>{stats.inactive}</h2>
                            </div>
                        </div>

                        <div className="users-stat-card">
                            <div className="users-stat-icon admins">
                                <ShieldCheck size={22} />
                            </div>
                            <div>
                                <p>Administrators</p>
                                <h2>{stats.admins}</h2>
                            </div>
                        </div>

                    </div>

                    <div className="users-table-card">

                        <div className="users-table-header">
                            <div>
                                <h2>System Users</h2>
                                <p>
                                    {filteredUsers.length} user(s) found
                                </p>
                            </div>
                        </div>

                        <div className="users-filters">

                            <div className="users-search">
                                <Search size={18} />
                                <input
                                    type="text"
                                    placeholder="Search by name or email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>

                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                            >
                                <option value="">All Roles</option>
                                <option value="admin">Administrator</option>
                                <option value="inventory_manager">
                                    Inventory Manager
                                </option>
                                <option value="cashier">Cashier</option>
                            </select>

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">All Statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                        </div>

                        <div className="users-table-wrapper">
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Date Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6" className="users-empty">
                                                Loading users...
                                            </td>
                                        </tr>
                                    ) : filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="users-empty">
                                                No users found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((user) => (
                                            <tr key={user.user_id}>
                                                <td>
                                                    <div className="users-name-cell">
                                                        <div className="users-avatar">
                                                            {user.full_name?.charAt(0).toUpperCase()}
                                                        </div>

                                                        <strong>
                                                            {user.full_name}
                                                        </strong>
                                                    </div>
                                                </td>

                                                <td>{user.email}</td>

                                                <td>
                                                    <select
                                                        className="users-role-select"
                                                        value={user.role}
                                                        onChange={(e) =>
                                                            handleRoleChange(
                                                                user,
                                                                e.target.value
                                                            )
                                                        }
                                                    >
                                                        <option value="admin">
                                                            Administrator
                                                        </option>
                                                        <option value="inventory_manager">
                                                            Inventory Manager
                                                        </option>
                                                        <option value="cashier">
                                                            Cashier
                                                        </option>
                                                    </select>
                                                </td>

                                                <td>
                                                    <span className={`users-status ${user.status}`}>
                                                        {user.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(user.created_at)}
                                                </td>

                                                <td>
                                                    <button
                                                        className={`users-action-btn ${user.status === "active" ? "deactivate" : "activate"}`}
                                                        onClick={() => handleStatusChange(user)}
                                                        title={user.status === "active" ? "Deactivate user" : "Activate user"}
                                                    >
                                                        <Power size={17} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </div>

                    {showForm && (
                        <UserForm
                            onSubmit={handleCreateUser}
                            onClose={() => setShowForm(false)}
                            loading={saving}
                        />
                    )}

                </div>
            </main>
        </div>
    );
}

export default Users;
