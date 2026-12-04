import { AlertTriangle } from "lucide-react";

function LowStock({ products = [] }) {
    return (
        <div className="dashboard-panel">

            <div className="panel-header">
                <div>
                    <h3>Low Stock Alerts</h3>
                    <p>Products requiring restocking</p>
                </div>

                <AlertTriangle size={21} color="#ea580c" />
            </div>

            {products.length === 0 ? (
                <div className="empty-state">
                    No low-stock products found.
                </div>
            ) : (
                <div className="low-stock-list">

                    {products.map((product) => (
                        <div
                            className="low-stock-item"
                            key={product.product_id}
                        >

                            <div className="low-stock-product">
                                <strong>{product.product_name}</strong>

                                <span>
                                    SKU: {product.sku}
                                </span>
                            </div>

                            <div className="stock-quantity">
                                <strong>
                                    {product.quantity_on_hand}
                                </strong>

                                <span>
                                    Reorder at {product.reorder_level}
                                </span>
                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default LowStock;