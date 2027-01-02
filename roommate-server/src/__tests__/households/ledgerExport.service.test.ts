import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { LedgerExportService } from '@src/households/ledgerExport.service';
import { HouseholdRepository } from '@src/households/household.repo';
import { makeHousehold, makeLedgerData } from './household.factories';
import type { LedgerExportCsvResult } from '@src/households/household.types';

vi.mock('@src/households/household.repo', () => ({
  HouseholdRepository: {
    getHouseholdById: vi.fn(),
    getLedgerData: vi.fn(),
  },
}));

describe('LedgerExportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return 404 when household does not exist', async () => {
    // Arrange
    vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue(null);

    // Act
    const result = await LedgerExportService.export('hh-missing', 'json');

    // Assert
    expect(result.status).toBe(StatusCodes.NOT_FOUND);
    expect(HouseholdRepository.getLedgerData).not.toHaveBeenCalled();
  });

  it('should export structured JSON ledger when format is json', async () => {
    // Arrange
    vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue(
      makeHousehold({ householdId: 'hh-1', name: 'Beachside Villa' })
    );
    vi.mocked(HouseholdRepository.getLedgerData).mockResolvedValue(makeLedgerData());

    // Act
    const result = await LedgerExportService.export('hh-1', 'json');
    const data = result.data as {
      household: { householdId: string; name: string };
      expenses: unknown[];
      settlements: unknown[];
      chores: unknown[];
    };

    // Assert
    expect(result.status).toBe(StatusCodes.OK);
    expect(data.household.name).toBe('Beachside Villa');
    expect(data.expenses).toHaveLength(1);
    expect(data.settlements).toHaveLength(1);
    expect(data.chores).toHaveLength(1);
  });

  it('should neutralize CSV formula injection payloads (CWE-1236)', async () => {
    // Arrange
    vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue(
      makeHousehold({ name: 'Beachside Villa' })
    );
    vi.mocked(HouseholdRepository.getLedgerData).mockResolvedValue(
      makeLedgerData({
        expenses: [
          {
            expenseId: 'exp-1',
            description: '=CMD("calc")',
            amount: 10,
            createdAt: new Date('2026-01-02T10:00:00.000Z'),
            paidBy: { name: '+Evil', email: 'evil@roommate.dev' },
          },
        ],
      })
    );

    // Act
    const result = await LedgerExportService.export('hh-1', 'csv');
    const data = result.data as LedgerExportCsvResult;

    // Assert
    expect(result.status).toBe(StatusCodes.OK);
    expect(data.filename).toBe('ledger-beachside-villa.csv');
    expect(data.csv).toContain('"\'=CMD(""calc"")"');
    expect(data.csv).toContain('"\'+Evil"');
  });

  it('should return sanitized 500 error when repository throws', async () => {
    // Arrange
    vi.mocked(HouseholdRepository.getHouseholdById).mockRejectedValue(
      new Error('Internal DB password leak')
    );

    // Act
    const result = await LedgerExportService.export('hh-1', 'json');

    // Assert
    expect(result.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(result.message).toBe('Failed to export ledger');
  });
});
