
import { useState } from "react";
import { X, UserPlus, Eye, EyeOff } from "lucide-react";

function UserForm({ onSubmit, onClose, loading }) {
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "cashier"
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const { full_name, email, password, confirmPassword, role } = formData;

        if (!full_name.trim() || !email.trim() || !password) {
            setError("Please complete all required fields.");
            return;
        }

        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (!/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password)) {
            setError("Password must contain uppercase, lowercase and numeric characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            await onSubmit({
                full_name: full_name.trim(),
                email: email.trim(),
                password,
                role
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create user. Please try again."
            );
        }
    };

    return (
        <div className="user-modal-overlay" onClick={onClose}>
            <div
                className="user-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="user-modal-header">
                    <div className="user-modal-title">
                        <div className="user-modal-icon">
                            <UserPlus size={22} />
                        </div>

                        <div>
                            <h2>Create New User</h2>
                            <p>Add a new system account</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="user-close-btn"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close form"
                    >
                        <X size={21} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="user-modal-body">

                        {error && (
                            <div className="user-form-error">
                                {error}
                            </div>
                        )}

                        <div className="user-form-group">
                            <label htmlFor="full_name">Full Name</label>

                            <input
                                type="text"
                                id="full_name"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                placeholder="Enter full name"
                                required
                            />
                        </div>

                        <div className="user-form-group">
                            <label htmlFor="email">Email Address</label>

                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter email address"
                                required
                            />
                        </div>

                        <div className="user-form-group">
                            <label htmlFor="password">Password</label>

                            <div className="user-password-field">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Create a password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>

                            <small>
                                At least 8 characters, including uppercase,
                                lowercase and a number.
                            </small>
                        </div>

                        <div className="user-form-group">
                            <label htmlFor="confirmPassword">
                                Confirm Password
                            </label>

                            <div className="user-password-field">
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Confirm password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword(!showConfirmPassword)
                                    }
                                    aria-label="Toggle confirm password visibility"
                                >
                                    {showConfirmPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>
                        </div>

                        <div className="user-form-group">
                            <label htmlFor="role">User Role</label>

                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="cashier">Cashier</option>
                                <option value="inventory_manager">
                                    Inventory Manager
                                </option>
                                <option value="admin">Administrator</option>
                            </select>
                        </div>

                    </div>

                    <div className="user-modal-footer">
                        <button
                            type="button"
                            className="user-cancel-btn"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="user-submit-btn"
                            disabled={loading}
                        >
                            <UserPlus size={18} />
                            {loading ? "Creating..." : "Create User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default UserForm;
