
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";

import api from "../../services/api";

import Sidebar from "../../components/layout/Sidebar";
import Header from "../../components/layout/Header";
import SaleForm from "../../components/forms/SaleForm";

import "../../styles/sales.css";

function NewSale() {
    const navigate = useNavigate();

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    async function handleCreateSale(saleData) {
        try {
            setSaving(true);
            setError("");

            await api.post("/sales", saleData);

            navigate("/sales");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to complete sale."
            );

            throw err;
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <div className="dashboard-main">

                <Header />

                <main className="dashboard-content sales-page new-sale-page">

                    {/* PAGE HEADER */}

                    <div className="sales-page-header">

                        <div>
                            <h1>New Sale</h1>

                            <p>
                                Add products, select a payment method
                                and complete a customer transaction.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="sales-refresh-button new-sale-back-button"
                            onClick={() => navigate("/sales")}
                        >
                            <ArrowLeft size={17} />
                            Sales History
                        </button>

                    </div>

                    {/* ERROR */}

                    {error && (
                        <div className="sales-alert sales-alert-error">
                            <span>{error}</span>
                        </div>
                    )}

                    {/* SALE FORM */}

                    <div className="new-sale-container">

                        <div className="new-sale-card-header">

                            <div className="new-sale-card-icon">
                                <ShoppingCart size={22} />
                            </div>

                            <div>
                                <h2>Record New Sale</h2>

                                <p>
                                    Select products and enter transaction details.
                                </p>
                            </div>

                        </div>

                        <SaleForm
                            onSubmit={handleCreateSale}
                            onCancel={() => navigate("/sales")}
                            saving={saving}
                        />

                    </div>

                </main>

            </div>

        </div>
    );
}

export default NewSale;
