
import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, allowedRoles }) {

    const { user, loading } = useAuth();

    // Wait while authentication is being checked
    if (loading) {
        return (
            <div className="auth-loading">
                <div className="auth-spinner"></div>
                <p>Loading your account...</p>
            </div>
        );
    }

    // Redirect unauthenticated users to login
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Check user permissions
    if (
        allowedRoles &&
        !allowedRoles.includes(user.role)
    ) {
        return <Navigate to="/unauthorized" replace />;
    }

    // Support both children and React Router Outlet
    return children ? children : <Outlet />;
}

export default ProtectedRoute;
