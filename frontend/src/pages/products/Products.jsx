import { useCallback, useEffect, useState } from "react";

import {
    Plus,
    Search,
    Pencil,
    Archive,
    RefreshCw,
    Package
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import ProductForm from "../../components/forms/ProductForm";

import "../../styles/dashboard.css";
import "../../styles/products.css";

function Products() {
    const { user } = useAuth();

    const canManageProducts = [
        "admin",
        "inventory_manager"
    ].includes(user?.role);

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [search, setSearch] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [status, setStatus] = useState("active");

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 0,
        limit: 10
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [notice, setNotice] = useState("");

    const fetchCategories = useCallback(async () => {
        try {
            const response = await api.get("/categories");

            setCategories(response.data.data || []);
        } catch (err) {
            console.error("Unable to load categories:", err);
        }
    }, []);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const params = {
                page,
                limit: pagination.limit,
                status
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (categoryId) {
                params.category_id = categoryId;
            }

            const response = await api.get("/products", {
                params
            });

            setProducts(response.data.data || []);

            setPagination((previous) => ({
                ...previous,
                ...(response.data.pagination || {})
            }));

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to retrieve products."
            );
        } finally {
            setLoading(false);
        }
    }, [page, pagination.limit, search, categoryId, status]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    function openAddForm() {
        setEditingProduct(null);
        setShowForm(true);
    }

    function openEditForm(product) {
        setEditingProduct(product);
        setShowForm(true);
    }

    async function handleSaveProduct(productData) {
        setSubmitting(true);

        try {
            if (editingProduct) {
                await api.put(
                    `/products/${editingProduct.product_id}`,
                    productData
                );

                setNotice("Product updated successfully.");
            } else {
                await api.post("/products", productData);

                setNotice("Product created successfully.");
            }

            setShowForm(false);
            setEditingProduct(null);
            await fetchProducts();

        } catch (err) {
            throw err;
        } finally {
            setSubmitting(false);
        }
    }

    async function handleArchive(product) {
        const confirmed = window.confirm(
            `Are you sure you want to archive ${product.product_name}?`
        );

        if (!confirmed) return;

        try {
            await api.patch(
                `/products/${product.product_id}/archive`
            );

            setNotice("Product archived successfully.");
            await fetchProducts();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to archive product."
            );
        }
    }

    function handleSearchChange(e) {
        setSearch(e.target.value);
        setPage(1);
    }

    function handleCategoryChange(e) {
        setCategoryId(e.target.value);
        setPage(1);
    }

    function handleStatusChange(e) {
        setStatus(e.target.value);
        setPage(1);
    }

    function formatMoney(value) {
        return Number(value || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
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

                    <div className="products-heading">
                        <div>
                            <h1>Product Management</h1>
                            <p>
                                Manage products, prices and inventory information.
                            </p>
                        </div>

                        {canManageProducts && (
                            <button
                                className="primary-button"
                                onClick={openAddForm}
                            >
                                <Plus size={18} />
                                Add Product
                            </button>
                        )}
                    </div>

                    {notice && (
                        <div className="product-success">
                            {notice}
                            <button onClick={() => setNotice("")}>×</button>
                        </div>
                    )}

                    {error && (
                        <div className="product-error">
                            {error}
                            <button onClick={() => setError("")}>×</button>
                        </div>
                    )}

                    <div className="products-toolbar">

                        <div className="product-search">
                            <Search size={19} />

                            <input
                                type="search"
                                placeholder="Search by product name or SKU..."
                                value={search}
                                onChange={handleSearchChange}
                            />
                        </div>

                        <select
                            value={categoryId}
                            onChange={handleCategoryChange}
                        >
                            <option value="">All Categories</option>

                            {categories.map((category) => (
                                <option
                                    key={category.category_id}
                                    value={category.category_id}
                                >
                                    {category.category_name}
                                </option>
                            ))}
                        </select>

                        {canManageProducts && (
                            <select
                                value={status}
                                onChange={handleStatusChange}
                            >
                                <option value="active">Active Products</option>
                                <option value="inactive">Archived Products</option>
                            </select>
                        )}

                        <button
                            className="refresh-button"
                            onClick={fetchProducts}
                            title="Refresh products"
                        >
                            <RefreshCw size={18} />
                        </button>

                    </div>

                    <div className="products-summary">
                        <div>
                            <Package size={20} />
                            <span>
                                {pagination.total || 0} products found
                            </span>
                        </div>
                    </div>

                    <div className="products-table-panel">

                        {loading ? (
                            <div className="products-empty">
                                Loading products...
                            </div>
                        ) : products.length === 0 ? (
                            <div className="products-empty">
                                <Package size={35} />
                                <h3>No products found</h3>
                                <p>
                                    Try changing your search or filters.
                                </p>
                            </div>
                        ) : (
                            <div className="table-responsive">

                                <table className="products-table">

                                    <thead>
                                        <tr>
                                            <th>SKU</th>
                                            <th>Product Name</th>
                                            <th>Category</th>
                                            <th>Cost Price</th>
                                            <th>Selling Price</th>
                                            <th>Quantity</th>
                                            <th>Status</th>
                                            {canManageProducts && <th>Actions</th>}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {products.map((product) => (
                                            <tr key={product.product_id}>

                                                <td>
                                                    <strong>{product.sku}</strong>
                                                </td>

                                                <td>
                                                    <div className="product-name-cell">
                                                        <strong>{product.product_name}</strong>

                                                        <span>
                                                            {product.description || "No description"}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    {product.category_name || "Uncategorized"}
                                                </td>

                                                <td>
                                                    KSh {formatMoney(product.cost_price)}
                                                </td>

                                                <td>
                                                    KSh {formatMoney(product.selling_price)}
                                                </td>

                                                <td>
                                                    <span className={
                                                        Number(product.quantity_on_hand) <=
                                                        Number(product.reorder_level)
                                                            ? "quantity-warning"
                                                            : "quantity-normal"
                                                    }>
                                                        {product.quantity_on_hand}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className={`product-status ${product.status}`}>
                                                        {product.status}
                                                    </span>
                                                </td>

                                                {canManageProducts && (
                                                    <td>
                                                        <div className="product-actions">

                                                            {product.status === "active" && (
                                                                <>
                                                                    <button
                                                                        className="edit-product-button"
                                                                        onClick={() => openEditForm(product)}
                                                                        title="Edit product"
                                                                    >
                                                                        <Pencil size={16} />
                                                                    </button>

                                                                    <button
                                                                        className="archive-product-button"
                                                                        onClick={() => handleArchive(product)}
                                                                        title="Archive product"
                                                                    >
                                                                        <Archive size={16} />
                                                                    </button>
                                                                </>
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

                        <div className="products-pagination">

                            <span>
                                Page {page} of {pagination.totalPages || 1}
                            </span>

                            <div>
                                <button
                                    disabled={page <= 1}
                                    onClick={() => setPage((previous) => previous - 1)}
                                >
                                    Previous
                                </button>

                                <button
                                    disabled={
                                        page >= (pagination.totalPages || 1)
                                    }
                                    onClick={() => setPage((previous) => previous + 1)}
                                >
                                    Next
                                </button>
                            </div>

                        </div>

                    </div>

                </div>

            </main>

            {showForm && (
                <ProductForm
                    product={editingProduct}
                    categories={categories}
                    onSubmit={handleSaveProduct}
                    onCancel={() => {
                        setShowForm(false);
                        setEditingProduct(null);
                    }}
                    submitting={submitting}
                />
            )}

        </div>
    );
}

export default Products;