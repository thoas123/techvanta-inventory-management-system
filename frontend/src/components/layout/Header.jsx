import { Menu, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

function Header({ onMenuClick }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    return (
        <header className="dashboard-header">

            <div className="header-left">
                <button
                    className="menu-button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                >
                    <Menu size={23} />
                </button>

                <div>
                    <h2>Inventory Dashboard</h2>
                    <p>Welcome to your workspace</p>
                </div>
            </div>

            <div className="header-right">

                <div className="header-user">
                    <div className="header-avatar">
                        {user?.full_name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="header-user-details">
                        <strong>{user?.full_name}</strong>
                        <span>{user?.role?.replace("_", " ")}</span>
                    </div>
                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                    title="Logout"
                >
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>

            </div>

        </header>
    );
}

export default Header;