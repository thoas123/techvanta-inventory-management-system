
function errorMiddleware(err, req, res, next) {
    console.error("Backend Error:", err);

    // If headers have already been sent, delegate to Express
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    // Handle MySQL duplicate entry errors
    if (err.code === "ER_DUP_ENTRY") {
        statusCode = 409;
        message = "A record with this information already exists.";
    }

    // Handle MySQL foreign key errors
    if (
        err.code === "ER_NO_REFERENCED_ROW_2" ||
        err.code === "ER_ROW_IS_REFERENCED_2"
    ) {
        statusCode = 400;
        message = "The requested related record does not exist or is in use.";
    }

    // Handle invalid JSON
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        statusCode = 400;
        message = "Invalid JSON request body.";
    }

    // Hide internal server details from users
    if (statusCode >= 500) {
        message = "An unexpected server error occurred.";
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
}

module.exports = errorMiddleware;
