
import axios from "axios";

// API URL from the Vite environment configuration
const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json"
    },
    timeout: 15000
});

// Attach JWT token to outgoing requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle API responses and errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!error.response) {
            error.userMessage =
                "Unable to connect to the server. Check your internet connection or try again.";

            return Promise.reject(error);
        }

        const status = error.response.status;
        const message = error.response.data?.message;

        // Do not clear the session for an incorrect login attempt
        const isLoginRequest = error.config?.url?.includes("/auth/login");

        if (status === 401 && !isLoginRequest) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }

        if (status === 401) {
            error.userMessage =
                message || "Your session has expired. Please log in again.";
        } else if (status === 403) {
            error.userMessage =
                message || "You do not have permission to perform this action.";
        } else if (status === 404) {
            error.userMessage =
                message || "The requested resource was not found.";
        } else if (status === 409) {
            error.userMessage =
                message || "This record already exists.";
        } else if (status === 422) {
            error.userMessage =
                message || "Please check the information you entered.";
        } else if (status >= 500) {
            error.userMessage =
                "A server error occurred. Please try again later.";
        } else {
            error.userMessage =
                message || "Something went wrong. Please try again.";
        }

        return Promise.reject(error);
    }
);

export default api;
