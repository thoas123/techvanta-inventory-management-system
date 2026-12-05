
import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    Edit,
    Trash2,
    Folder,
    Package,
    X,
    RefreshCw
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import CategoryForm from "../../components/forms/CategoryForm";

import "../../styles/categories.css";

function Categories() {
    const { user } = useAuth();

    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const canManage =
        user?.role === "admin" ||
        user?.role === "inventory_manager";

    const canDelete = user?.role === "admin";

    // =====================================
    // FETCH CATEGORIES
    // =====================================

    async function fetchCategories() {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/categories");

            const result = response.data.data;

            setCategories(
                Array.isArray(result) ? result : []
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load categories."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchCategories();
    }, []);

    // =====================================
    // SEARCH CATEGORIES
    // =====================================

    const filteredCategories = useMemo(() => {
        const searchTerm = search.trim().toLowerCase();

        if (!searchTerm) {
            return categories;
        }

        return categories.filter((category) => {
            const name = category.category_name || "";
            const description = category.description || "";

            return (
                name.toLowerCase().includes(searchTerm) ||
                description.toLowerCase().includes(searchTerm)
            );
        });
    }, [categories, search]);

    // =====================================
    // OPEN ADD FORM
    // =====================================

    function openAddForm() {
        setSelectedCategory(null);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    // =====================================
    // OPEN EDIT FORM
    // =====================================

    function openEditForm(category) {
        setSelectedCategory(category);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    // =====================================
    // CLOSE FORM
    // =====================================

    function closeForm() {
        if (saving) return;

        setShowForm(false);
        setSelectedCategory(null);
    }

    // =====================================
    // CREATE OR UPDATE CATEGORY
    // =====================================

    async function handleSaveCategory(categoryData) {
        try {
            setSaving(true);
            setError("");

            if (selectedCategory) {
                await api.put(
                    `/categories/${selectedCategory.category_id}`,
                    categoryData
                );

                setSuccess("Category updated successfully.");

            } else {
                await api.post(
                    "/categories",
                    categoryData
                );

                setSuccess("Category created successfully.");
            }

            setShowForm(false);
            setSelectedCategory(null);

            await fetchCategories();

        } catch (err) {
            throw err;
        } finally {
            setSaving(false);
        }
    }

    // =====================================
    // DELETE CATEGORY
    // =====================================

    async function handleDeleteCategory(category) {
        const productCount = Number(
            category.product_count || 0
        );

        if (productCount > 0) {
            setError(
                "This category cannot be deleted because it contains products."
            );

            setSuccess("");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${category.category_name}"?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.delete(
                `/categories/${category.category_id}`
            );

            setSuccess("Category deleted successfully.");

            await fetchCategories();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete category."
            );
        }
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

        return parsedDate.toLocaleDateString();
    }

    // =====================================
    // USER INTERFACE
    // =====================================

    return (
        <div className="dashboard-layout">

            {/* SIDEBAR */}
            <Sidebar />

            {/* MAIN CONTENT */}
            <div className="dashboard-main">

                {/* HEADER */}
                <Header />

                {/* CATEGORIES CONTENT */}
                <main className="dashboard-content categories-page">

                    {/* PAGE HEADING */}
                    <div className="categories-heading">

                        <div>
                            <h1>Category Management</h1>

                            <p>
                                Organize and manage your inventory
                                product categories.
                            </p>
                        </div>

                        {canManage && (
                            <button
                                className="category-add-button"
                                onClick={openAddForm}
                            >
                                <Plus size={18} />
                                Add Category
                            </button>
                        )}

                    </div>

                    {/* ERROR MESSAGE */}
                    {error && (
                        <div className="category-alert category-alert-error">

                            <span>{error}</span>

                            <button
                                onClick={() => setError("")}
                                aria-label="Close error"
                            >
                                <X size={18} />
                            </button>

                        </div>
                    )}

                    {/* SUCCESS MESSAGE */}
                    {success && (
                        <div className="category-alert category-alert-success">

                            <span>{success}</span>

                            <button
                                onClick={() => setSuccess("")}
                                aria-label="Close success message"
                            >
                                <X size={18} />
                            </button>

                        </div>
                    )}

                    {/* SUMMARY CARD */}
                    <div className="category-summary">

                        <div className="category-summary-icon">
                            <Folder size={24} />
                        </div>

                        <div>
                            <p>Total Categories</p>

                            <h2>{categories.length}</h2>
                        </div>

                    </div>

                    {/* CATEGORY TABLE CARD */}
                    <section className="categories-card">

                        {/* TOOLBAR */}
                        <div className="categories-toolbar">

                            <div className="categories-toolbar-title">
                                <h2>All Categories</h2>

                                <p>
                                    {filteredCategories.length} categories found
                                </p>
                            </div>

                            <div className="categories-toolbar-actions">

                                <div className="categories-search">

                                    <Search size={18} />

                                    <input
                                        type="text"
                                        placeholder="Search categories..."
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                    />

                                </div>

                                <button
                                    className="category-refresh-button"
                                    onClick={fetchCategories}
                                    disabled={loading}
                                    title="Refresh categories"
                                >
                                    <RefreshCw size={18} />
                                </button>

                            </div>

                        </div>

                        {/* LOADING */}
                        {loading ? (

                            <div className="categories-loading">
                                Loading categories...
                            </div>

                        ) : filteredCategories.length === 0 ? (

                            /* EMPTY STATE */
                            <div className="categories-empty">

                                <Folder size={45} />

                                <h3>No categories found</h3>

                                <p>
                                    Try another search or create a new category.
                                </p>

                                {canManage && (
                                    <button
                                        className="category-add-button"
                                        onClick={openAddForm}
                                    >
                                        <Plus size={17} />
                                        Add Category
                                    </button>
                                )}

                            </div>

                        ) : (

                            /* CATEGORY TABLE */
                            <div className="categories-table-wrapper">

                                <table className="categories-table">

                                    <thead>
                                        <tr>
                                            <th>Category</th>
                                            <th>Description</th>
                                            <th>Products</th>
                                            <th>Created Date</th>

                                            {(canManage || canDelete) && (
                                                <th>Actions</th>
                                            )}
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredCategories.map((category) => (

                                            <tr key={category.category_id}>

                                                <td>
                                                    <div className="category-name">

                                                        <div className="category-icon">
                                                            <Folder size={19} />
                                                        </div>

                                                        <strong>
                                                            {category.category_name}
                                                        </strong>

                                                    </div>
                                                </td>

                                                <td>
                                                    {category.description ||
                                                        "No description"}
                                                </td>

                                                <td>
                                                    <span className="product-count">
                                                        <Package size={15} />

                                                        {Number(
                                                            category.product_count || 0
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(category.created_at)}
                                                </td>

                                                {(canManage || canDelete) && (
                                                    <td>
                                                        <div className="category-actions">

                                                            {canManage && (
                                                                <button
                                                                    className="action-edit"
                                                                    onClick={() =>
                                                                        openEditForm(category)
                                                                    }
                                                                    title="Edit category"
                                                                >
                                                                    <Edit size={17} />
                                                                </button>
                                                            )}

                                                            {canDelete && (
                                                                <button
                                                                    className="action-delete"
                                                                    onClick={() =>
                                                                        handleDeleteCategory(category)
                                                                    }
                                                                    title="Delete category"
                                                                >
                                                                    <Trash2 size={17} />
                                                                </button>
                                                            )}

                                                        </div>
                                                    </td>
                                                )}

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>

                </main>

            </div>

            {/* ADD / EDIT MODAL */}
            {showForm && (

                <div className="category-modal-overlay">

                    <div className="category-modal">

                        <div className="category-modal-header">

                            <div>
                                <h2>
                                    {selectedCategory
                                        ? "Edit Category"
                                        : "Add New Category"}
                                </h2>

                                <p>
                                    Enter the category information below.
                                </p>
                            </div>

                            <button
                                onClick={closeForm}
                                className="category-modal-close"
                                disabled={saving}
                                aria-label="Close form"
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <CategoryForm
                            category={selectedCategory}
                            onSubmit={handleSaveCategory}
                            onCancel={closeForm}
                            loading={saving}
                        />

                    </div>

                </div>

            )}

        </div>
    );
}

export default Categories;
