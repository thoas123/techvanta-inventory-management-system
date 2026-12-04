
import { useEffect, useMemo, useState } from "react";

import {
    Plus,
    Minus,
    Trash2,
    ShoppingCart,
    Search,
    Save,
    X
} from "lucide-react";

import api from "../../services/api";

function SaleForm({
    onSubmit,
    onCancel,
    saving = false
}) {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");

    const [cart, setCart] = useState([]);

    const [paymentMethod, setPaymentMethod] = useState("cash");
    const [cashReceived, setCashReceived] = useState("");
    const [notes, setNotes] = useState("");

    const [loadingProducts, setLoadingProducts] = useState(true);
    const [error, setError] = useState("");

    // =====================================
    // FETCH PRODUCTS
    // =====================================

    useEffect(() => {
        async function fetchProducts() {
            try {
                setLoadingProducts(true);
                setError("");

                const response = await api.get("/products", {
                    params: {
                        limit: 100
                    }
                });

                const result = response.data?.data;

                const productList = Array.isArray(result)
                    ? result
                    : Array.isArray(result?.products)
                        ? result.products
                        : Array.isArray(response.data?.products)
                            ? response.data.products
                            : [];

                setProducts(
                    productList.filter(product =>
                        product.status === "active" ||
                        product.status === undefined
                    )
                );

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Failed to load products."
                );
            } finally {
                setLoadingProducts(false);
            }
        }

        fetchProducts();
    }, []);

    // =====================================
    // CURRENCY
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
    // PRODUCT DETAILS
    // =====================================

    function getProductId(product) {
        return Number(product.product_id);
    }

    function getProductStock(product) {
        return Number(product.quantity_on_hand || 0);
    }

    function getProductPrice(product) {
        return Number(product.selling_price || 0);
    }

    // =====================================
    // FILTER PRODUCTS
    // =====================================

    const filteredProducts = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!keyword) {
            return [];
        }

        return products.filter(product => {
            const name = String(product.product_name || "").toLowerCase();
            const sku = String(product.sku || "").toLowerCase();

            return name.includes(keyword) || sku.includes(keyword);
        }).slice(0, 10);
    }, [products, search]);

    // =====================================
    // ADD PRODUCT TO CART
    // =====================================

    function addToCart(product) {
        const productId = getProductId(product);
        const availableStock = getProductStock(product);

        if (availableStock <= 0) {
            setError("This product is out of stock.");
            return;
        }

        const existingItem = cart.find(
            item => item.product_id === productId
        );

        if (existingItem) {
            if (existingItem.quantity >= availableStock) {
                setError("You cannot sell more than the available stock.");
                return;
            }

            setCart(previous =>
                previous.map(item =>
                    item.product_id === productId
                        ? {
                            ...item,
                            quantity: item.quantity + 1
                        }
                        : item
                )
            );
        } else {
            setCart(previous => [
                ...previous,
                {
                    product_id: productId,
                    product_name: product.product_name,
                    sku: product.sku,
                    unit_price: getProductPrice(product),
                    quantity: 1,
                    available_stock: availableStock
                }
            ]);
        }

        setSearch("");
        setError("");
    }

    // =====================================
    // UPDATE QUANTITY
    // =====================================

    function updateQuantity(productId, quantity) {
        const item = cart.find(
            product => product.product_id === productId
        );

        if (!item) return;

        const newQuantity = Number(quantity);

        if (!Number.isInteger(newQuantity) || newQuantity < 1) {
            return;
        }

        if (newQuantity > item.available_stock) {
            setError(
                `Only ${item.available_stock} units are available for ${item.product_name}.`
            );
            return;
        }

        setError("");

        setCart(previous =>
            previous.map(product =>
                product.product_id === productId
                    ? {
                        ...product,
                        quantity: newQuantity
                    }
                    : product
            )
        );
    }

    function increaseQuantity(productId) {
        const item = cart.find(
            product => product.product_id === productId
        );

        if (!item) return;

        updateQuantity(productId, item.quantity + 1);
    }

    function decreaseQuantity(productId) {
        const item = cart.find(
            product => product.product_id === productId
        );

        if (!item || item.quantity <= 1) return;

        updateQuantity(productId, item.quantity - 1);
    }

    // =====================================
    // REMOVE PRODUCT
    // =====================================

    function removeFromCart(productId) {
        setCart(previous =>
            previous.filter(
                item => item.product_id !== productId
            )
        );

        setError("");
    }

    // =====================================
    // CALCULATE TOTALS
    // =====================================

    const total = useMemo(() => {
        return cart.reduce(
            (sum, item) =>
                sum + item.unit_price * item.quantity,
            0
        );
    }, [cart]);

    const totalItems = useMemo(() => {
        return cart.reduce(
            (sum, item) => sum + item.quantity,
            0
        );
    }, [cart]);

    const change = Math.max(
        0,
        Number(cashReceived || 0) - total
    );

    // =====================================
    // SUBMIT SALE
    // =====================================

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");

        if (cart.length === 0) {
            setError("Please add at least one product.");
            return;
        }

        if (paymentMethod === "cash" && cashReceived !== "") {
            if (Number(cashReceived) < total) {
                setError("Cash received cannot be less than the sale total.");
                return;
            }
        }

        const saleData = {
            payment_method: paymentMethod,
            notes: notes.trim(),
            items: cart.map(item => ({
                product_id: item.product_id,
                quantity: item.quantity
            }))
        };

        try {
            await onSubmit(saleData);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to complete sale."
            );
        }
    }

    // =====================================
    // PAGE
    // =====================================

    return (
        <form className="sale-form" onSubmit={handleSubmit}>

            {/* ERROR */}

            {error && (
                <div className="sale-form-error">
                    {error}
                </div>
            )}

            {/* PRODUCT SECTION */}

            <section className="sale-form-section">

                <div className="sale-form-section-header">

                    <div>
                        <h3>
                            <ShoppingCart size={19} />
                            Select Products
                        </h3>
                    </div>

                    <span className="sale-item-count">
                        {totalItems} items
                    </span>

                </div>

                {/* SEARCH */}

                <div className="sale-product-search">

                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search product name or SKU..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        disabled={loadingProducts || saving}
                    />

                </div>

                {/* SEARCH RESULTS */}

                {search.trim() !== "" && (

                    <div className="sale-search-results">

                        {filteredProducts.length === 0 ? (

                            <p>No matching products found.</p>

                        ) : (

                            filteredProducts.map(product => {
                                const stock = getProductStock(product);

                                const alreadyAdded = cart.some(
                                    item =>
                                        item.product_id === getProductId(product)
                                );

                                return (
                                    <div
                                        className="sale-search-result"
                                        key={product.product_id}
                                    >

                                        <div>
                                            <strong>
                                                {product.product_name}
                                            </strong>

                                            <span>
                                                SKU: {product.sku || "-"}
                                            </span>

                                            <span>
                                                Available stock: {stock}
                                            </span>
                                        </div>

                                        <div className="sale-search-result-right">

                                            <strong>
                                                {formatCurrency(
                                                    getProductPrice(product)
                                                )}
                                            </strong>

                                            <button
                                                type="button"
                                                disabled={
                                                    stock <= 0 ||
                                                    saving
                                                }
                                                onClick={() => addToCart(product)}
                                            >
                                                <Plus size={15} />
                                                {alreadyAdded ? "Add More" : "Add"}
                                            </button>

                                        </div>

                                    </div>
                                );
                            })
                        )}

                    </div>
                )}

                {loadingProducts && (
                    <div className="sale-form-loading">
                        Loading products...
                    </div>
                )}

                {!loadingProducts && products.length === 0 && (
                    <div className="sale-empty-products">
                        No active products are available.
                    </div>
                )}

            </section>

            {/* CART SECTION */}

            <section className="sale-form-section">

                <div className="sale-form-section-header">
                    <h3>Shopping Cart</h3>
                </div>

                {cart.length === 0 ? (

                    <div className="sale-cart-empty">

                        <ShoppingCart size={38} />

                        <h4>Your cart is empty</h4>

                        <p>
                            Search for products above and add them to this sale.
                        </p>

                    </div>

                ) : (

                    <div className="sale-cart-items">

                        {cart.map(item => (

                            <div
                                className="sale-cart-item"
                                key={item.product_id}
                            >

                                <div className="sale-cart-product">

                                    <strong>
                                        {item.product_name}
                                    </strong>

                                    <span>
                                        {item.sku || "No SKU"} ·{" "}
                                        {formatCurrency(item.unit_price)} each
                                    </span>

                                </div>

                                <div className="sale-cart-quantity">

                                    <button
                                        type="button"
                                        disabled={item.quantity <= 1 || saving}
                                        onClick={() =>
                                            decreaseQuantity(item.product_id)
                                        }
                                    >
                                        <Minus size={14} />
                                    </button>

                                    <input
                                        type="number"
                                        min="1"
                                        max={item.available_stock}
                                        value={item.quantity}
                                        disabled={saving}
                                        onChange={event =>
                                            updateQuantity(
                                                item.product_id,
                                                event.target.value
                                            )
                                        }
                                    />

                                    <button
                                        type="button"
                                        disabled={
                                            item.quantity >= item.available_stock ||
                                            saving
                                        }
                                        onClick={() =>
                                            increaseQuantity(item.product_id)
                                        }
                                    >
                                        <Plus size={14} />
                                    </button>

                                </div>

                                <strong className="sale-cart-subtotal">
                                    {formatCurrency(
                                        item.unit_price * item.quantity
                                    )}
                                </strong>

                                <button
                                    type="button"
                                    className="sale-remove-item-button"
                                    disabled={saving}
                                    title="Remove product"
                                    onClick={() =>
                                        removeFromCart(item.product_id)
                                    }
                                >
                                    <Trash2 size={17} />
                                </button>

                            </div>

                        ))}

                    </div>

                )}

            </section>

            {/* PAYMENT SECTION */}

            <section className="sale-form-section">

                <div className="sale-form-section-header">
                    <h3>Payment Information</h3>
                </div>

                <div className="sale-form-grid">

                    <div className="sale-form-group">

                        <label htmlFor="payment_method">
                            Payment Method
                        </label>

                        <select
                            id="payment_method"
                            value={paymentMethod}
                            disabled={saving}
                            onChange={event => {
                                setPaymentMethod(event.target.value);
                                setCashReceived("");
                            }}
                        >
                            <option value="cash">Cash</option>
                            <option value="mpesa">M-Pesa</option>
                            <option value="bank">Bank Transfer</option>
                            <option value="card">Card</option>
                        </select>

                    </div>

                    {paymentMethod === "cash" && (

                        <div className="sale-form-group">

                            <label htmlFor="cash_received">
                                Cash Received (KES)
                            </label>

                            <input
                                id="cash_received"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Enter amount received"
                                value={cashReceived}
                                disabled={saving}
                                onChange={event =>
                                    setCashReceived(event.target.value)
                                }
                            />

                        </div>

                    )}

                </div>

                {paymentMethod === "cash" &&
                    cashReceived !== "" && (
                    <div className="sale-change-display">

                        <span>Change to Customer</span>

                        <strong>
                            {formatCurrency(change)}
                        </strong>

                    </div>
                )}

                <div className="sale-form-group sale-notes">

                    <label htmlFor="sale_notes">
                        Transaction Notes (Optional)
                    </label>

                    <textarea
                        id="sale_notes"
                        rows="3"
                        placeholder="Enter any additional transaction information..."
                        value={notes}
                        disabled={saving}
                        onChange={event => setNotes(event.target.value)}
                    />

                </div>

            </section>

            {/* SUMMARY */}

            <section className="sale-summary-section">

                <h2>Sale Summary</h2>

                <div className="sale-summary-row">
                    <span>Products</span>
                    <strong>{cart.length}</strong>
                </div>

                <div className="sale-summary-row">
                    <span>Total Quantity</span>
                    <strong>{totalItems}</strong>
                </div>

                <div className="sale-summary-total">
                    <span>Total Amount</span>

                    <strong>
                        {formatCurrency(total)}
                    </strong>
                </div>

                {paymentMethod === "cash" &&
                    cashReceived !== "" && (
                    <div className="sale-summary-row">
                        <span>Change</span>

                        <strong className="sale-change">
                            {formatCurrency(change)}
                        </strong>
                    </div>
                )}

            </section>

            {/* ACTIONS */}

            <div className="sale-form-actions">

                <button
                    type="button"
                    className="sale-cancel-button"
                    disabled={saving}
                    onClick={onCancel}
                >
                    <X size={17} />
                    Cancel
                </button>

                <button
                    type="submit"
                    className="sale-submit-button"
                    disabled={
                        saving ||
                        loadingProducts ||
                        cart.length === 0
                    }
                >
                    <Save size={17} />

                    {saving ? "Processing Sale..." : "Complete Sale"}
                </button>

            </div>

        </form>
    );
}

export default SaleForm;
