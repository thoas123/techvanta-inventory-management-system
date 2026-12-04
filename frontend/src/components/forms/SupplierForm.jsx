
import { useEffect, useState } from "react";

function SupplierForm({
    supplier,
    onSubmit,
    onCancel,
    saving = false
}) {
    const [formData, setFormData] = useState({
        supplier_name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: ""
    });

    const [error, setError] = useState("");

    // Populate form when editing a supplier
    useEffect(() => {
        if (supplier) {
            setFormData({
                supplier_name: supplier.supplier_name || "",
                contact_person: supplier.contact_person || "",
                phone: supplier.phone || "",
                email: supplier.email || "",
                address: supplier.address || ""
            });
        } else {
            setFormData({
                supplier_name: "",
                contact_person: "",
                phone: "",
                email: "",
                address: ""
            });
        }

        setError("");
    }, [supplier]);

    // Handle input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.supplier_name.trim()) {
            setError("Supplier name is required.");
            return;
        }

        if (
            formData.email.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
        ) {
            setError("Please enter a valid email address.");
            return;
        }

        try {
            await onSubmit({
                supplier_name: formData.supplier_name.trim(),
                contact_person: formData.contact_person.trim(),
                phone: formData.phone.trim(),
                email: formData.email.trim() || null,
                address: formData.address.trim()
            });
        } catch (err) {
            setError(err.message || "Unable to save supplier.");
        }
    };

    return (
        <form
            className="supplier-form"
            onSubmit={handleSubmit}
        >
            {error && (
                <div className="supplier-form-error">
                    {error}
                </div>
            )}

            <div className="supplier-form-group">
                <label htmlFor="supplier_name">
                    Supplier Name *
                </label>

                <input
                    type="text"
                    id="supplier_name"
                    name="supplier_name"
                    value={formData.supplier_name}
                    onChange={handleChange}
                    placeholder="Enter supplier name"
                    required
                    maxLength={150}
                />
            </div>

            <div className="supplier-form-group">
                <label htmlFor="contact_person">
                    Contact Person
                </label>

                <input
                    type="text"
                    id="contact_person"
                    name="contact_person"
                    value={formData.contact_person}
                    onChange={handleChange}
                    placeholder="Enter contact person's name"
                    maxLength={100}
                />
            </div>

            <div className="supplier-form-row">

                <div className="supplier-form-group">
                    <label htmlFor="phone">
                        Phone Number
                    </label>

                    <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                        maxLength={30}
                    />
                </div>

                <div className="supplier-form-group">
                    <label htmlFor="email">
                        Email Address
                    </label>

                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="supplier@example.com"
                        maxLength={150}
                    />
                </div>

            </div>

            <div className="supplier-form-group">
                <label htmlFor="address">
                    Physical Address
                </label>

                <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter supplier address"
                    rows="3"
                    maxLength={255}
                />
            </div>

            <div className="supplier-form-actions">
                <button
                    type="button"
                    className="supplier-cancel-button"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="supplier-submit-button"
                    disabled={saving}
                >
                    {saving
                        ? "Saving..."
                        : supplier
                            ? "Update Supplier"
                            : "Save Supplier"}
                </button>
            </div>
        </form>
    );
}

export default SupplierForm;
