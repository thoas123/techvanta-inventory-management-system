
import { NavLink } from "react-router-dom";

import {
    LayoutDashboard,
    Package,
    Tags,
    Truck,
    ShoppingCart,
    Receipt,
    Boxes,
    BarChart3,
    Users,
    ClipboardList,
    X
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

function Sidebar({ isOpen = false, closeSidebar = () => {} }) {
    const { user } = useAuth();

    const role = user?.role;

    // Administrator navigation
    const adminLinks = [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "Products",
            path: "/products",
            icon: Package
        },
        {
            name: "Categories",
            path: "/categories",
            icon: Tags
        },
        {
            name: "Suppliers",
            path: "/suppliers",
            icon: Truck
        },
        {
            name: "Purchases",
            path: "/purchases",
            icon: ShoppingCart
        },
        {
            name: "Sales",
            path: "/sales",
            icon: Receipt
        },
        {
            name: "Stock Management",
            path: "/stock",
            icon: Boxes
        },
        {
            name: "Reports",
            path: "/reports",
            icon: BarChart3
        },
        {
            name: "Users",
            path: "/users",
            icon: Users
        },
        {
            name: "Activity Logs",
            path: "/activity-logs",
            icon: ClipboardList
        }
    ];

    // Inventory manager navigation
    const managerLinks = [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "Products",
            path: "/products",
            icon: Package
        },
        {
            name: "Categories",
            path: "/categories",
            icon: Tags
        },
        {
            name: "Suppliers",
            path: "/suppliers",
            icon: Truck
        },
        {
            name: "Purchases",
            path: "/purchases",
            icon: ShoppingCart
        },
        {
            name: "Sales",
            path: "/sales",
            icon: Receipt
        },
        {
            name: "Stock Management",
            path: "/stock",
            icon: Boxes
        },
        {
            name: "Reports",
            path: "/reports",
            icon: BarChart3
        }
    ];

    // Cashier navigation
    const cashierLinks = [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "New Sale",
            path: "/sales/new",
            icon: ShoppingCart
        },
        {
            name: "Sales History",
            path: "/sales",
            icon: Receipt
        },
        {
            name: "Products",
            path: "/products",
            icon: Package
        }
    ];

    // Select navigation according to user role
    let links = [];

    switch (role) {
        case "admin":
            links = adminLinks;
            break;

        case "inventory_manager":
            links = managerLinks;
            break;

        case "cashier":
            links = cashierLinks;
            break;

        default:
            links = [];
    }

    return (
        <>
            {/* Mobile sidebar overlay */}
            {isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`sidebar ${isOpen ? "sidebar-open" : ""}`}
            >

                {/* Brand */}
                <div className="sidebar-brand">

                    <div className="brand-icon">
                        <Package size={25} />
                    </div>

                    <div>
                        <h2>TechVanta</h2>
                        <span>Inventory System</span>
                    </div>

                    <button
                        type="button"
                        className="sidebar-close"
                        onClick={closeSidebar}
                        aria-label="Close navigation"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* Navigation heading */}
                <div className="sidebar-section-title">
                    MAIN MENU
                </div>

                {/* Navigation links */}
                <nav className="sidebar-nav">

                    {links.map((link) => {
                        const Icon = link.icon;

                        return (
                            <NavLink
                                key={link.path}
                                to={link.path}
                                end={
                                    link.path === "/dashboard" ||
                                    link.path === "/sales"
                                }
                                className={({ isActive }) =>
                                    `sidebar-link ${
                                        isActive ? "active" : ""
                                    }`
                                }
                                onClick={closeSidebar}
                            >

                                <Icon size={19} />

                                <span>{link.name}</span>

                            </NavLink>
                        );
                    })}

                </nav>

                {/* Logged-in user */}
                <div className="sidebar-footer">

                    <div className="sidebar-user-avatar">
                        {user?.full_name
                            ?.charAt(0)
                            .toUpperCase() || "U"}
                    </div>

                    <div className="sidebar-user-info">

                        <strong>
                            {user?.full_name || "User"}
                        </strong>

                        <span>
                            {role
                                ? role.replace("_", " ")
                                : "Unknown role"}
                        </span>

                    </div>

                </div>

            </aside>
        </>
    );
}

export default Sidebar;
