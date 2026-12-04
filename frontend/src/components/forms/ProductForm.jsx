import { useEffect, useState } from "react";

function ProductForm({
    product,
    categories,
    onSubmit,
    onCancel,
    submitting
}) {
    const [formData, setFormData] = useState({
        category_id: "",
        sku: "",
        product_name: "",
        description: "",
        cost_price: "",
        selling_price: "",
        reorder_level: 5
    });

    const [error, setError] = useState("");

    useEffect(() => {
        if (product) {
            setFormData({
                category_id: product.category_id || "",
                sku: product.sku || "",
                product_name: product.product_name || "",
                description: product.description || "",
                cost_price: product.cost_price ?? "",
                selling_price: product.selling_price ?? "",
                reorder_level: product.reorder_level ?? 5
            });
        }
    }, [product]);

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (Number(formData.selling_price) < Number(formData.cost_price)) {
            setError("Selling price should not be lower than cost price.");
            return;
        }

        try {
            await onSubmit({
                ...formData,
                category_id: Number(formData.category_id),
                cost_price: Number(formData.cost_price),
                selling_price: Number(formData.selling_price),
                reorder_level: Number(formData.reorder_level)
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.errors?.[0]?.msg ||
                err.message ||
                "Unable to save product."
            );
        }
    }

    return (
        <div className="product-modal-overlay">
            <div className="product-modal">

                <div className="product-modal-header">
                    <div>
                        <h2>{product ? "Edit Product" : "Add New Product"}</h2>
                        <p>
                            {product
                                ? "Update the product information."
                                : "Enter the details of the new product."}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onCancel}
                        aria-label="Close form"
                    >
                        ×
                    </button>
                </div>

                {error && (
                    <div className="product-form-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="product-form-grid">

                        <div className="product-form-group">
                            <label htmlFor="product_name">Product Name *</label>
                            <input
                                id="product_name"
                                name="product_name"
                                value={formData.product_name}
                                onChange={handleChange}
                                required
                                maxLength="150"
                            />
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="sku">SKU *</label>
                            <input
                                id="sku"
                                name="sku"
                                value={formData.sku}
                                onChange={handleChange}
                                required
                                maxLength="50"
                            />
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="category_id">Category *</label>
                            <select
                                id="category_id"
                                name="category_id"
                                value={formData.category_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select category</option>

                                {categories.map((category) => (
                                    <option
                                        key={category.category_id}
                                        value={category.category_id}
                                    >
                                        {category.category_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="cost_price">Cost Price (KSh) *</label>
                            <input
                                id="cost_price"
                                name="cost_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.cost_price}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="selling_price">Selling Price (KSh) *</label>
                            <input
                                id="selling_price"
                                name="selling_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.selling_price}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="product-form-group">
                            <label htmlFor="reorder_level">Reorder Level *</label>
                            <input
                                id="reorder_level"
                                name="reorder_level"
                                type="number"
                                min="0"
                                step="1"
                                value={formData.reorder_level}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="product-form-group full-width">
                            <label htmlFor="description">Description</label>
                            <textarea
                                id="description"
                                name="description"
                                rows="3"
                                value={formData.description}
                                onChange={handleChange}
                                maxLength="1000"
                            />
                        </div>

                    </div>

                    <p className="product-stock-note">
                        Initial stock is set to zero. Record incoming stock
                        through the Purchases or Stock Management module.
                    </p>

                    <div className="product-form-actions">
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={onCancel}
                            disabled={submitting}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : product
                                    ? "Update Product"
                                    : "Save Product"}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
}

export default ProductForm;