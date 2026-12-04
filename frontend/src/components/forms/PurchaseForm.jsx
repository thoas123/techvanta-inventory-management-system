
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../../services/api";

function PurchaseForm({
    onSubmit,
    onCancel,
    saving = false
}) {
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);

    const [supplierId, setSupplierId] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState([
        {
            product_id: "",
            quantity: 1,
            unit_cost: ""
        }
    ]);

    const [error, setError] = useState("");
    const [loadingData, setLoadingData] = useState(true);

    // =====================================
    // LOAD SUPPLIERS AND PRODUCTS
    // =====================================

    useEffect(() => {
        let active = true;

        async function fetchFormData() {
            try {
                setLoadingData(true);
                setError("");

                const [supplierResponse, productResponse] =
                    await Promise.all([
                        api.get("/suppliers", {
                            params: { status: "active" }
                        }),
                        api.get("/products", {
                            params: {
                                status: "active",
                                limit: 100
                            }
                        })
                    ]);

                const supplierResult = supplierResponse.data.data;
                const productResult = productResponse.data.data;

                const supplierList = Array.isArray(supplierResult)
                    ? supplierResult
                    : supplierResult?.suppliers || [];

                const productList = Array.isArray(productResult)
                    ? productResult
                    : productResult?.products || [];

                if (active) {
                    setSuppliers(supplierList);
                    setProducts(productList);
                }

            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Failed to load suppliers and products."
                    );
                }
            } finally {
                if (active) {
                    setLoadingData(false);
                }
            }
        }

        fetchFormData();

        return () => {
            active = false;
        };
    }, []);

    // =====================================
    // ADD PRODUCT ROW
    // =====================================

    function addItem() {
        setItems(previousItems => [
            ...previousItems,
            {
                product_id: "",
                quantity: 1,
                unit_cost: ""
            }
        ]);

        setError("");
    }

    // =====================================
    // REMOVE PRODUCT ROW
    // =====================================

    function removeItem(index) {
        setItems(previousItems => {
            if (previousItems.length <= 1) {
                return previousItems;
            }

            return previousItems.filter(
                (_, itemIndex) => itemIndex !== index
            );
        });

        setError("");
    }

    // =====================================
    // UPDATE PRODUCT ROW
    // =====================================

    function updateItem(index, field, value) {
        setItems(previousItems =>
            previousItems.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        [field]: value
                    }
                    : item
            )
        );

        setError("");
    }

    // =====================================
    // CALCULATE TOTAL
    // =====================================

    const totalAmount = items.reduce((total, item) => {
        return total +
            (Number(item.quantity) || 0) *
            (Number(item.unit_cost) || 0);
    }, 0);

    // =====================================
    // SUBMIT PURCHASE
    // =====================================

    async function handleSubmit(event) {
        event.preventDefault();

        if (saving) return;

        setError("");

        if (!supplierId) {
            setError("Please select a supplier.");
            return;
        }

        if (items.length === 0) {
            setError("Add at least one product.");
            return;
        }

        for (let index = 0; index < items.length; index++) {
            const item = items[index];

            if (!item.product_id) {
                setError(
                    `Please select a product in row ${index + 1}.`
                );
                return;
            }

            if (
                !Number.isInteger(Number(item.quantity)) ||
                Number(item.quantity) < 1
            ) {
                setError(
                    `Enter a valid quantity in row ${index + 1}.`
                );
                return;
            }

            if (
                item.unit_cost === "" ||
                !Number.isFinite(Number(item.unit_cost)) ||
                Number(item.unit_cost) < 0
            ) {
                setError(
                    `Enter a valid unit cost in row ${index + 1}.`
                );
                return;
            }
        }

        const productIds = items.map(
            item => Number(item.product_id)
        );

        if (new Set(productIds).size !== productIds.length) {
            setError(
                "A product cannot appear more than once. Update its quantity instead."
            );
            return;
        }

        const purchaseData = {
            supplier_id: Number(supplierId),

            items: items.map(item => ({
                product_id: Number(item.product_id),
                quantity: Number(item.quantity),
                unit_cost: Number(item.unit_cost)
            })),

            notes: notes.trim()
        };

        try {
            await onSubmit(purchaseData);
        } catch (err) {
            setError(
                err.message ||
                "Failed to create purchase."
            );
        }
    }

    // =====================================
    // LOADING DISPLAY
    // =====================================

    if (loadingData) {
        return (
            <div className="purchase-form-loading">
                Loading suppliers and products...
            </div>
        );
    }

    // =====================================
    // FORM
    // =====================================

    return (
        <form
            className="purchase-form"
            onSubmit={handleSubmit}
        >

            {error && (
                <div className="purchase-form-error">
                    {error}
                </div>
            )}

            {/* SUPPLIER */}

            <div className="purchase-form-group">

                <label htmlFor="supplier_id">
                    Select Supplier
                </label>

                <select
                    id="supplier_id"
                    value={supplierId}
                    onChange={event =>
                        setSupplierId(event.target.value)
                    }
                    required
                    disabled={saving}
                >
                    <option value="">
                        Choose supplier
                    </option>

                    {suppliers.map(supplier => (
                        <option
                            key={supplier.supplier_id}
                            value={supplier.supplier_id}
                        >
                            {supplier.supplier_name}
                        </option>
                    ))}

                </select>

                {suppliers.length === 0 && (
                    <small>
                        No active suppliers found.
                    </small>
                )}

            </div>

            {/* PURCHASE ITEMS */}

            <div className="purchase-form-section">

                <div className="purchase-form-section-header">

                    <h3>Purchase Items</h3>

                    <button
                        type="button"
                        className="purchase-add-item-button"
                        onClick={addItem}
                        disabled={saving}
                    >
                        <Plus size={16} />
                        Add Product
                    </button>

                </div>

                {/* DYNAMIC PRODUCT ROWS */}

                {items.map((item, index) => (

                    <div
                        className="purchase-item-row"
                        key={index}
                    >

                        {/* PRODUCT */}

                        <div className="purchase-form-group">

                            <label>
                                Product
                            </label>

                            <select
                                value={item.product_id}
                                onChange={event =>
                                    updateItem(
                                        index,
                                        "product_id",
                                        event.target.value
                                    )
                                }
                                required
                                disabled={saving}
                            >
                                <option value="">
                                    Choose product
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

                        </div>

                        {/* QUANTITY */}

                        <div className="purchase-form-group">

                            <label>
                                Quantity
                            </label>

                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={item.quantity}
                                onChange={event =>
                                    updateItem(
                                        index,
                                        "quantity",
                                        event.target.value
                                    )
                                }
                                required
                                disabled={saving}
                            />

                        </div>

                        {/* UNIT COST */}

                        <div className="purchase-form-group">

                            <label>
                                Unit Cost (KES)
                            </label>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unit_cost}
                                onChange={event =>
                                    updateItem(
                                        index,
                                        "unit_cost",
                                        event.target.value
                                    )
                                }
                                required
                                disabled={saving}
                            />

                        </div>

                        {/* REMOVE BUTTON */}

                        <button
                            type="button"
                            className="purchase-remove-item-button"
                            onClick={() => removeItem(index)}
                            disabled={saving || items.length === 1}
                            title="Remove product"
                        >
                            <Trash2 size={18} />
                        </button>

                    </div>

                ))}

                {products.length === 0 && (
                    <p className="purchase-empty-products">
                        No active products found. Add products before
                        creating a purchase.
                    </p>
                )}

            </div>

            {/* NOTES */}

            <div className="purchase-form-group">

                <label htmlFor="purchase_notes">
                    Notes
                </label>

                <textarea
                    id="purchase_notes"
                    rows="3"
                    value={notes}
                    onChange={event =>
                        setNotes(event.target.value)
                    }
                    placeholder="Optional purchase notes"
                    disabled={saving}
                />

            </div>

            {/* TOTAL */}

            <div className="purchase-form-total">

                <span>
                    Estimated Total
                </span>

                <strong>
                    KES {totalAmount.toLocaleString("en-KE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    })}
                </strong>

            </div>

            {/* ACTION BUTTONS */}

            <div className="purchase-form-actions">

                <button
                    type="button"
                    className="purchase-cancel-button"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="purchase-submit-button"
                    disabled={
                        saving ||
                        suppliers.length === 0 ||
                        products.length === 0
                    }
                >
                    {saving ? "Saving..." : "Create Purchase"}
                </button>

            </div>

        </form>
    );
}

export default PurchaseForm;
