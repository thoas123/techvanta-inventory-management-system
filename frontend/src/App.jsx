
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./routes/ProtectedRoute";

// Authentication pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Unauthorized from "./pages/Unauthorized";

// Main pages
import Dashboard from "./pages/dashboard/Dashboard";
import Products from "./pages/products/Products";
import Categories from "./pages/categories/Categories";
import Suppliers from "./pages/suppliers/Suppliers";
import Purchases from "./pages/purchases/Purchases";
import Sales from "./pages/sales/Sales";
import NewSale from "./pages/sales/NewSale";
import Stock from "./pages/stock/StockManagement";
import Reports from "./pages/reports/Reports";
import Users from "./pages/users/Users";
import ActivityLogs from "./pages/activity-logs/ActivityLogs";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>

                    {/* Public routes */}
                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/unauthorized"
                        element={<Unauthorized />}
                    />

                    {/* Routes available to all authenticated users */}
                    <Route element={<ProtectedRoute />}>

                        <Route
                            path="/dashboard"
                            element={<Dashboard />}
                        />

                        <Route
                            path="/products"
                            element={<Products />}
                        />

                        <Route
                            path="/sales"
                            element={<Sales />}
                        />

                        <Route
                            path="/sales/new"
                            element={<NewSale />}
                        />

                    </Route>

                    {/* Administrator and Inventory Manager */}
                    <Route
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "admin",
                                    "inventory_manager"
                                ]}
                            />
                        }
                    >

                        <Route
                            path="/categories"
                            element={<Categories />}
                        />

                        <Route
                            path="/suppliers"
                            element={<Suppliers />}
                        />

                        <Route
                            path="/purchases"
                            element={<Purchases />}
                        />

                        <Route
                            path="/stock"
                            element={<Stock />}
                        />

                        <Route
                            path="/reports"
                            element={<Reports />}
                        />

                    </Route>

                    {/* Administrator only */}
                    <Route
                        element={
                            <ProtectedRoute
                                allowedRoles={["admin"]}
                            />
                        }
                    >

                        <Route
                            path="/users"
                            element={<Users />}
                        />

                        <Route
                            path="/activity-logs"
                            element={<ActivityLogs />}
                        />

                    </Route>

                    {/* Default route */}
                    <Route
                        path="/"
                        element={
                            <Navigate
                                to="/dashboard"
                                replace
                            />
                        }
                    />

                    {/* Unknown routes */}
                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/dashboard"
                                replace
                            />
                        }
                    />

                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
