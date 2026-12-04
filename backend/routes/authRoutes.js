const express = require("express");

const router = express.Router();

const {
  registerUser,
  loginUser,
  getCurrentUser,
} = require("../controllers/authController");

const {
  registerValidator,
  loginValidator,
} = require("../validators/authValidator");

const { validationResult } = require("express-validator");

const { authenticateToken } = require("../middleware/authMiddleware");

// Validation middleware
function checkValidation(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }

  next();
}

// Registration
router.post("/register", registerValidator, checkValidation, registerUser);

// Login
router.post("/login", loginValidator, checkValidation, loginUser);

// Current authenticated user
router.get("/me", authenticateToken, getCurrentUser);

module.exports = router;
