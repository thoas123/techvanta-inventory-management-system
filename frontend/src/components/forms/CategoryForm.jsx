
import { useEffect, useState } from "react";

function CategoryForm({
    category,
    onSubmit,
    onCancel,
    loading
}) {
    const [formData, setFormData] = useState({
        category_name: "",
        description: ""
    });

    const [error, setError] = useState("");

    useEffect(() => {
        if (category) {
            setFormData({
                category_name: category.category_name || "",
                description: category.description || ""
            });
        } else {
            setFormData({
                category_name: "",
                description: ""
            });
        }

        setError("");
    }, [category]);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!formData.category_name.trim()) {
            setError("Category name is required.");
            return;
        }

        try {
            await onSubmit({
                category_name: formData.category_name.trim(),
                description: formData.description.trim()
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to save category. Please try again."
            );
        }
    }

    return (
        <form
            className="category-form"
            onSubmit={handleSubmit}
        >

            <div className="category-form-group">

                <label htmlFor="category_name">
                    Category Name *
                </label>

                <input
                    type="text"
                    id="category_name"
                    name="category_name"
                    value={formData.category_name}
                    onChange={handleChange}
                    placeholder="e.g. Computers"
                    maxLength="100"
                    required
                />

            </div>

            <div className="category-form-group">

                <label htmlFor="description">
                    Description
                </label>

                <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe this product category"
                    rows="4"
                    maxLength="500"
                />

            </div>

            {error && (
                <div className="category-form-error">
                    {error}
                </div>
            )}

            <div className="category-form-actions">

                <button
                    type="button"
                    className="category-cancel-button"
                    onClick={onCancel}
                    disabled={loading}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="category-submit-button"
                    disabled={loading}
                >
                    {loading
                        ? "Saving..."
                        : category
                            ? "Update Category"
                            : "Create Category"}
                </button>

            </div>

        </form>
    );
}

export default CategoryForm;