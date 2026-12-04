
import { useEffect, useState } from "react";
import { AlertCircle, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import api from "../../services/api";

function StockAdjustmentForm({ onSubmit, onCancel, saving = false }) {
    const [products, setProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);

    const [formData, setFormData] = useState({
        product_id: "",
        direction: "IN",
        quantity: 1,
        notes: ""
    });

    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function fetchProducts() {
            try {
                const response = await api.get("/products", {
                    params: {
                        status: "active",
                        limit: 100
                    }
                });

                const result = response.data.data;
                const productList = Array.isArray(result)
                    ? result
                    : result?.products || [];

                if (active) {
                    setProducts(productList);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load products. Please try again."
                    );
                }
            } finally {
                if (active) {
                    setLoadingProducts(false);
                }
            }
        }

        fetchProducts();

        return () => {
            active = false;
        };
    }, []);

    const selectedProduct = products.find(
        product => String(product.product_id) === String(formData.product_id)
    );

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!formData.product_id) {
            setError("Please select a product.");
            return;
        }

        const quantity = Number(formData.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            setError("Quantity must be a whole number greater than zero.");
            return;
        }

        if (!formData.notes.trim()) {
            setError("Please provide a reason for this adjustment.");
            return;
        }

        if (
            formData.direction === "OUT" &&
            selectedProduct &&
            quantity > Number(selectedProduct.quantity_on_hand)
        ) {
            setError("Adjustment quantity cannot exceed available stock.");
            return;
        }

        try {
            await onSubmit({
                product_id: Number(formData.product_id),
                direction: formData.direction,
                quantity,
                notes: formData.notes.trim()
            });
        } catch (err) {
            setError(err.message || "Unable to record stock adjustment.");
        }
    }

    return (
        <form className="stock-adjustment-form" onSubmit={handleSubmit}>
            {error && (
                <div className="stock-form-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <div className="stock-form-group">
                <label htmlFor="stock-product">Select Product</label>

                <select
                    id="stock-product"
                    name="product_id"
                    value={formData.product_id}
                    onChange={handleChange}
                    disabled={loadingProducts || saving}
                    required
                >
                    <option value="">
                        {loadingProducts ? "Loading products..." : "Choose a product"}
                    </option>

                    {products.map(product => (
                        <option
                            key={product.product_id}
                            value={product.product_id}
                        >
                            {product.product_name} ({product.sku})
                        </option>
                    ))}
                </select>

                {!loadingProducts && products.length === 0 && (
                    <small>No active products were found.</small>
                )}
            </div>

            {selectedProduct && (
                <div className="stock-current-quantity">
                    <span>Current quantity</span>
                    <strong>
                        {selectedProduct.quantity_on_hand ?? 0} units
                    </strong>
                </div>
            )}

            <div className="stock-form-group">
                <label>Adjustment Type</label>

                <div className="stock-direction-options">
                    <button
                        type="button"
                        className={
                            formData.direction === "IN"
                                ? "stock-direction-button active stock-in"
                                : "stock-direction-button"
                        }
                        onClick={() =>
                            setFormData(previous => ({
                                ...previous,
                                direction: "IN"
                            }))
                        }
                        disabled={saving}
                    >
                        <ArrowDownToLine size={18} />
                        Stock In
                    </button>

                    <button
                        type="button"
                        className={
                            formData.direction === "OUT"
                                ? "stock-direction-button active stock-out"
                                : "stock-direction-button"
                        }
                        onClick={() =>
                            setFormData(previous => ({
                                ...previous,
                                direction: "OUT"
                            }))
                        }
                        disabled={saving}
                    >
                        <ArrowUpFromLine size={18} />
                        Stock Out
                    </button>
                </div>

                <small>
                    Stock In increases the quantity. Stock Out decreases it.
                </small>
            </div>

            <div className="stock-form-group">
                <label htmlFor="stock-quantity">Quantity</label>

                <input
                    id="stock-quantity"
                    type="number"
                    name="quantity"
                    min="1"
                    step="1"
                    value={formData.quantity}
                    onChange={handleChange}
                    disabled={saving}
                    required
                />
            </div>

            <div className="stock-form-group">
                <label htmlFor="stock-notes">Reason / Notes</label>

                <textarea
                    id="stock-notes"
                    name="notes"
                    rows="3"
                    placeholder="Explain why this stock adjustment is being made..."
                    value={formData.notes}
                    onChange={handleChange}
                    disabled={saving}
                    required
                />
            </div>

            <div className="stock-form-actions">
                <button
                    type="button"
                    className="stock-cancel-button"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="stock-submit-button"
                    disabled={saving || loadingProducts || products.length === 0}
                >
                    {saving ? "Saving..." : "Record Adjustment"}
                </button>
            </div>
        </form>
    );
}

export default StockAdjustmentForm;
