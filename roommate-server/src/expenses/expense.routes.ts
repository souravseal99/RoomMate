import { Router } from 'express';
import { ExpenseController } from '@src/expenses/expense.controller';
import ensureAuthenticated from '@src/auth/middlewares/ensureAuthenticated';
import authorizeHousehold from '@src/auth/middlewares/authorizeHousehold';
import { createExpenseValidator } from '@src/expenses/expenseValidator';
import { settlementValidator } from '@src/expenses/settlementValidator';
import validationErrorHandler from '@common/middlewares/validationErrorHandler';

const expenseRouter = Router();

expenseRouter.post(
  '/add',
  ensureAuthenticated,
  authorizeHousehold(),
  ...createExpenseValidator,
  validationErrorHandler,
  ExpenseController.create
);

expenseRouter.get(
  '/for/:householdId',
  ensureAuthenticated,
  authorizeHousehold(),
  ExpenseController.getExpensesByHousehold
);

expenseRouter.delete('/:expenseId', ensureAuthenticated, ExpenseController.delete);

expenseRouter.get(
  '/for/:householdId/balances',
  ensureAuthenticated,
  authorizeHousehold(),
  ExpenseController.getBalances
);

// Settlement endpoints
expenseRouter.post(
  '/settlement',
  ensureAuthenticated,
  authorizeHousehold(),
  ...settlementValidator,
  validationErrorHandler,
  ExpenseController.createSettlement
);

expenseRouter.get(
  '/settlement/for/:householdId',
  ensureAuthenticated,
  authorizeHousehold(),
  ExpenseController.getSettlements
);

export default expenseRouter;
