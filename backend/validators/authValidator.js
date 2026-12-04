const { body } = require("express-validator");
const registerValidator = [
  body("full_name")
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ max: 100 })
    .withMessage("Full name must not exceed 100 characters"),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Enter a valid email address"),

  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must contain atleast 8 characters")
    .matches(/[A-Z]/)
    .withMessage("Password mst contain an UpperCase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain a number"),
];

const loginValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Enter a valid email address"),

  body("password").notEmpty().withMessage("Password required"),
];

module.exports = {
  registerValidator,
  loginValidator,
};
