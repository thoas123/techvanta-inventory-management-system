
import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("user");

            return savedUser ? JSON.parse(savedUser) : null;

        } catch (error) {
            localStorage.removeItem("user");
            return null;
        }
    });

    const [loading, setLoading] = useState(() => {
        return Boolean(localStorage.getItem("token")) &&
            !localStorage.getItem("user");
    });

    const authRequest = useRef(null);

    // Extract user information from different API response formats
    function extractUser(response) {
        const data = response?.data ?? response;

        return (
            data?.user ||
            data?.data?.user ||
            data?.data ||
            null
        );
    }

    // Save authenticated user
    function saveUser(userData) {
        localStorage.setItem(
            "user",
            JSON.stringify(userData)
        );

        setUser(userData);
    }

    // Clear authentication information
    function clearAuth() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setUser(null);
    }

    // Login
    async function login(email, password) {

        const response = await api.post("/auth/login", {
            email,
            password
        });

        const data = response.data;

        const token =
            data?.token ||
            data?.data?.token;

        const loggedInUser = extractUser(response);

        if (!token || !loggedInUser?.user_id) {
            throw new Error(
                "The server returned an invalid login response."
            );
        }

        // Cancel any previous authentication check
        authRequest.current?.abort();

        localStorage.setItem("token", token);

        saveUser(loggedInUser);

        setLoading(false);

        return loggedInUser;
    }

    // Register a new cashier account
    async function register(userData) {

        const response = await api.post(
            "/auth/register",
            userData
        );

        const data = response.data;

        const token =
            data?.token ||
            data?.data?.token;

        const registeredUser = extractUser(response);

        if (!token || !registeredUser?.user_id) {
            throw new Error(
                "The server returned an invalid registration response."
            );
        }

        authRequest.current?.abort();

        localStorage.setItem("token", token);

        saveUser(registeredUser);

        setLoading(false);

        return registeredUser;
    }

    // Logout
    function logout() {

        authRequest.current?.abort();

        clearAuth();

        setLoading(false);
    }

    // Verify existing authentication token
    useEffect(() => {

        let active = true;

        async function loadCurrentUser() {

            const token = localStorage.getItem("token");

            if (!token) {
                if (active) {
                    clearAuth();
                    setLoading(false);
                }

                return;
            }

            // Display cached user immediately while checking the token
            let cachedUser = null;

            try {
                const savedUser = localStorage.getItem("user");

                cachedUser = savedUser
                    ? JSON.parse(savedUser)
                    : null;

            } catch (error) {
                localStorage.removeItem("user");
            }

            if (cachedUser?.user_id && active) {
                setUser(cachedUser);
                setLoading(false);
            }

            const controller = new AbortController();

            authRequest.current = controller;

            try {

                const response = await api.get("/auth/me", {
                    signal: controller.signal
                });

                if (!active) return;

                const currentUser = extractUser(response);

                if (!currentUser?.user_id) {
                    clearAuth();
                    return;
                }

                saveUser(currentUser);

            } catch (error) {

                if (!active || error.name === "CanceledError" ||
                    error.name === "AbortError") {
                    return;
                }

                const status = error.response?.status;

                // Clear authentication only when the server rejects
                // the token as unauthorized or forbidden.
                if (status === 401 || status === 403) {
                    clearAuth();
                }

                // For network/server errors, retain cached user data.
                console.error(
                    "Authentication verification failed:",
                    error.message
                );

            } finally {

                if (active) {
                    setLoading(false);
                }

                if (authRequest.current === controller) {
                    authRequest.current = null;
                }
            }
        }

        loadCurrentUser();

        return () => {
            active = false;
            authRequest.current?.abort();
        };

    }, []);

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom hook for accessing authentication
export function useAuth() {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider."
        );
    }

    return context;
}

export default AuthContext;