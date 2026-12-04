
require("dotenv").config();

const app = require("./app");
const pool = require("./config/db");

const PORT = process.env.PORT || 5000;
const HOST = "0.0.0.0";

async function startServer() {
    try {
        // Test database connection
        const connection = await pool.getConnection();

        await connection.ping();
        connection.release();

        console.log("MySQL database connected successfully.");

        // Start Express server
        const server = app.listen(PORT, HOST, () => {
            console.log(`Server running on port ${PORT}`);
        });

        // Handle unexpected server errors
        server.on("error", (error) => {
            console.error("Server error:", error.message);
            process.exit(1);
        });

        // Graceful shutdown
        async function shutdown(signal) {
            console.log(`${signal} received. Shutting down server...`);

            server.close(async () => {
                try {
                    await pool.end();
                    console.log("Database connections closed.");
                    process.exit(0);
                } catch (error) {
                    console.error("Shutdown error:", error.message);
                    process.exit(1);
                }
            });
        }

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));

    } catch (error) {
        console.error("Unable to start the server.");
        console.error(error.message);

        process.exit(1);
    }
}

startServer();