
const { query } = require("express-validator");

const salesSummaryValidator = [
    query("period")
        .optional()
        .isIn(["7days", "30days", "12months"])
        .withMessage(
            "Period must be 7days, 30days or 12months"
        )
];

const dateRangeValidator = [
    query("from")
        .isISO8601()
        .withMessage("A valid from date is required"),

    query("to")
        .isISO8601()
        .withMessage("A valid to date is required")
];

module.exports = {
    salesSummaryValidator,
    dateRangeValidator
};
