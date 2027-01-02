import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { ShoppingCartService } from '@src/shopping-cart/shoppingCart.service';
import { ShoppingCartRepo } from '@src/shopping-cart/shoppingCart.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { householdEventHub } from '@src/events/householdEventHub';

vi.mock('@src/shopping-cart/shoppingCart.repo');
vi.mock('@src/household-members/householdMember.repo');
vi.mock('@src/events/householdEventHub', () => ({
  householdEventHub: {
    publish: vi.fn(),
  },
}));

describe('ShoppingCartService.checkout & addLowStockItems (IB1-IB2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkout (IB1)', () => {
    it('rejects non-member with 403', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const res = await ShoppingCartService.checkout('hh-1', 'outsider', {
        purchasedItemIds: ['c-1'],
        amount: 50,
        description: 'Weekly groceries',
      });

      expect(res.status).toBe(StatusCodes.FORBIDDEN);
      expect(ShoppingCartRepo.checkout).not.toHaveBeenCalled();
    });

    it('rejects duplicate or empty purchasedItemIds with 400', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);

      const emptyRes = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: [],
        amount: 50,
        description: 'Groceries',
      });
      const dupRes = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1', 'c-1'],
        amount: 50,
        description: 'Groceries',
      });

      expect(emptyRes.status).toBe(StatusCodes.BAD_REQUEST);
      expect(dupRes.status).toBe(StatusCodes.BAD_REQUEST);
      expect(ShoppingCartRepo.checkout).not.toHaveBeenCalled();
    });

    it('rejects non-positive or over-limit amount with 400', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);

      const zeroRes = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1'],
        amount: 0,
        description: 'Groceries',
      });
      const overRes = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1'],
        amount: 1_000_001,
        description: 'Groceries',
      });

      expect(zeroRes.status).toBe(StatusCodes.BAD_REQUEST);
      expect(overRes.status).toBe(StatusCodes.BAD_REQUEST);
      expect(ShoppingCartRepo.checkout).not.toHaveBeenCalled();
    });

    it('rejects outsider in splitWithMemberIds with 400', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: 'u-1' },
        { userId: 'u-2' },
      ] as never);

      const res = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1'],
        amount: 120,
        description: 'Groceries',
        splitWithMemberIds: ['u-1', 'user-outsider'],
      });

      expect(res.status).toBe(StatusCodes.BAD_REQUEST);
      expect(ShoppingCartRepo.checkout).not.toHaveBeenCalled();
    });

    it('completes valid checkout with rounded amount and returns 201', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: 'u-1' },
        { userId: 'u-2' },
      ] as never);
      vi.mocked(ShoppingCartRepo.checkout).mockResolvedValue({
        expenseId: 'exp-1',
      } as never);

      const res = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1'],
        amount: 99.999,
        description: '  Milk & Bread  ',
      });

      expect(res.status).toBe(StatusCodes.CREATED);
      expect(ShoppingCartRepo.checkout).toHaveBeenCalledWith({
        householdId: 'hh-1',
        userId: 'u-1',
        purchasedItemIds: ['c-1'],
        amount: 100,
        description: 'Milk & Bread',
        splitWithMemberIds: ['u-1', 'u-2'],
      });
    });

    it('sanitizes unexpected DB errors during checkout without leaking raw message (I1)', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: 'u-1' },
      ] as never);
      vi.mocked(ShoppingCartRepo.checkout).mockRejectedValue(
        new Error('Prisma P2025 secret_table constraint failure')
      );

      const res = await ShoppingCartService.checkout('hh-1', 'u-1', {
        purchasedItemIds: ['c-1'],
        amount: 50,
        description: 'Groceries',
      });

      expect(res.status).toBe(StatusCodes.CONFLICT);
      expect(res.message).toBe('Checkout failed');
      expect(res.message).not.toContain('secret_table');
      expect(res.message).not.toContain('Prisma');
    });
  });

  describe('addLowStockItems (IB2)', () => {
    it('rejects non-member with 403', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const res = await ShoppingCartService.addLowStockItems('hh-1', 'outsider');

      expect(res.status).toBe(StatusCodes.FORBIDDEN);
      expect(ShoppingCartRepo.addLowStockItems).not.toHaveBeenCalled();
    });

    it('publishes LOW_STOCK_ITEMS_ADDED when items are imported', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);
      vi.mocked(ShoppingCartRepo.addLowStockItems).mockResolvedValue({ count: 3 } as never);

      const res = await ShoppingCartService.addLowStockItems('hh-1', 'u-1');

      expect(res.status).toBe(StatusCodes.CREATED);
      expect(householdEventHub.publish).toHaveBeenCalledWith({
        householdId: 'hh-1',
        action: 'LOW_STOCK_ITEMS_ADDED',
        payload: { actorId: 'u-1', count: 3 },
      });
    });

    it('skips event publish when no low-stock items are imported', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as never);
      vi.mocked(ShoppingCartRepo.addLowStockItems).mockResolvedValue({ count: 0 } as never);

      const res = await ShoppingCartService.addLowStockItems('hh-1', 'u-1');

      expect(res.status).toBe(StatusCodes.CREATED);
      expect(householdEventHub.publish).not.toHaveBeenCalled();
    });
  });
});
