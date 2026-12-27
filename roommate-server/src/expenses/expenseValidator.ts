import { body } from 'express-validator';

export const createExpenseValidator = [
  body('householdId').trim().notEmpty().withMessage('Household ID is required'),
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('Expense amount must be a positive number greater than 0'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Expense description is required')
    .isLength({ max: 200 })
    .withMessage('Expense description must be 200 characters or fewer'),
  body('sharedWith').optional().isArray().withMessage('sharedWith must be an array of user IDs'),
];
