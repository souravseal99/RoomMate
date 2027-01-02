import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '@common/utils/ApiResponse';
import { createModuleLogger } from '@common/utils/logger';
import { HouseholdRepository } from '@src/households/household.repo';
import type { LedgerExportCsvResult } from '@src/households/household.types';

const logger = createModuleLogger('ledger-export');

/** Sanitize cell to prevent CSV / Formula Injection (CWE-1236). */
function sanitizeCsvCell(val: string | null | undefined): string {
  if (!val) return '""';
  let str = String(val).replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str}"`;
}

export class LedgerExportService {
  static async export(householdId: string, format = 'json') {
    try {
      const household = await HouseholdRepository.getHouseholdById(householdId);
      if (!household) {
        return ApiResponse.error('Household not found', StatusCodes.NOT_FOUND);
      }

      const { expenses, settlements, chores } =
        await HouseholdRepository.getLedgerData(householdId);

      if (format.toLowerCase() === 'csv') {
        const rows: string[] = ['Type,ID,Description,Amount,Date,PaidBy_Assignee,Status_Recipient'];

        for (const e of expenses) {
          rows.push(
            `Expense,${e.expenseId},${sanitizeCsvCell(e.description)},${e.amount},${e.createdAt.toISOString()},${sanitizeCsvCell(e.paidBy?.name || 'Member')},Recorded`
          );
        }

        for (const s of settlements) {
          const desc = sanitizeCsvCell(`Settlement: ${s.fromUser.name} to ${s.toUser.name}`);
          rows.push(
            `Settlement,${s.settlementId},${desc},${s.amount},${s.createdAt.toISOString()},${sanitizeCsvCell(s.fromUser.name)},${sanitizeCsvCell(s.toUser.name)}`
          );
        }

        for (const c of chores) {
          const status = c.completed ? 'Completed' : 'Pending';
          rows.push(
            `Chore,${c.choreId},${sanitizeCsvCell(c.description)},0,${c.nextDue.toISOString()},${sanitizeCsvCell(c.assignedTo?.name || 'Unassigned')},${status}`
          );
        }

        const payload: LedgerExportCsvResult = {
          csv: rows.join('\n'),
          filename: `ledger-${household.name.toLowerCase().replace(/\s+/g, '-')}.csv`,
        };

        return ApiResponse.success(payload, 'Ledger exported successfully as CSV');
      }

      return ApiResponse.success(
        {
          household: {
            householdId: household.householdId,
            name: household.name,
          },
          expenses,
          settlements,
          chores,
          exportedAt: new Date().toISOString(),
        },
        'Ledger exported successfully'
      );
    } catch (err) {
      logger.error({ err, householdId, format }, 'Failed to export household ledger');
      return ApiResponse.error('Failed to export ledger', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }
}
