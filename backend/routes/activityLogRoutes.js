
const express = require("express");

const router = express.Router();

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

const activityLogController = require("../controllers/activityLogController");

// Only administrators can view activity logs
router.get(
    "/",
    authenticateToken,
    authorizeRoles("admin"),
    activityLogController.getAllActivityLogs
);

module.exports = router;
