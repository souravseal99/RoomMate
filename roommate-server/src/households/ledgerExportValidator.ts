import { query } from "express-validator";
import { isLedgerDate } from "./ledgerDateRange";

export const ledgerExportValidator = [
  query("startDate")
    .optional()
    .custom(isLedgerDate)
    .withMessage("startDate must be a valid UTC date (YYYY-MM-DD)"),
  query("endDate")
    .optional()
    .custom(isLedgerDate)
    .withMessage("endDate must be a valid UTC date (YYYY-MM-DD)")
    .bail()
    .custom((endDate, { req }) => {
      const startDate = req.query?.startDate;
      return !isLedgerDate(startDate) || startDate <= endDate;
    })
    .withMessage("startDate must not be after endDate"),
  query("format")
    .optional()
    .custom(
      (value) =>
        typeof value === "string" &&
        ["csv", "json"].includes(value.toLowerCase()),
    )
    .withMessage("format must be csv or json"),
];
