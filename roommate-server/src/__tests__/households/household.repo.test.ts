import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role } from '@generated/prisma/client';
import { HouseholdRepository } from '@src/households/household.repo';
import prisma from '@src/common/utils/prisma';
import { nanoid } from 'nanoid';

vi.mock('@src/common/utils/prisma', () => ({
  default: {
    household: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
    householdMember: {
      deleteMany: vi.fn(),
    },
    expenseSplit: {
      deleteMany: vi.fn(),
    },
    expense: {
      deleteMany: vi.fn(),
    },
    chore: {
      deleteMany: vi.fn(),
    },
    inventoryItem: {
      deleteMany: vi.fn(),
    },
    shoppingCart: {
      deleteMany: vi.fn(),
    },
    settlement: {
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  },
}));

vi.mock('nanoid', () => ({
  nanoid: vi.fn(),
}));

describe('HouseholdRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create household with admin role', async () => {
      const mockHousehold = {
        householdId: 'household-123',
        name: 'My Apartment',
        inviteCode: 'ABC12345',
        settings: {},
        createdAt: new Date('2025-11-05'),
        members: [
          {
            householdMemberId: 'member-123',
            userId: 'user-123',
            householdId: 'household-123',
            role: Role.ADMIN,
          },
        ],
      };

      vi.mocked(nanoid).mockReturnValue('ABC12345');
      vi.mocked(prisma.household.create).mockResolvedValue(mockHousehold);

      const result = await HouseholdRepository.create('My Apartment', 'user-123', Role.ADMIN);

      expect(nanoid).toHaveBeenCalledWith(8);
      expect(prisma.household.create).toHaveBeenCalledWith({
        data: {
          name: 'My Apartment',
          inviteCode: 'ABC12345',
          settings: expect.objectContaining({
            inviteCodeExpiresAt: expect.any(String),
            inviteCodeCreatedAt: expect.any(String),
          }),
          members: {
            create: {
              userId: 'user-123',
              role: Role.ADMIN,
            },
          },
        },
        include: { members: true },
      });
      expect(result).toEqual(mockHousehold);
      expect(result.members[0].role).toBe(Role.ADMIN);
    });

    it('should create household with default MEMBER role', async () => {
      const mockHousehold = {
        householdId: 'household-456',
        name: 'Shared House',
        inviteCode: 'XYZ98765',
        settings: {},
        createdAt: new Date('2025-11-05'),
        members: [
          {
            householdMemberId: 'member-456',
            userId: 'user-456',
            householdId: 'household-456',
            role: Role.MEMBER,
          },
        ],
      };

      vi.mocked(nanoid).mockReturnValue('XYZ98765');
      vi.mocked(prisma.household.create).mockResolvedValue(mockHousehold);

      const result = await HouseholdRepository.create('Shared House', 'user-456');

      expect(prisma.household.create).toHaveBeenCalledWith({
        data: {
          name: 'Shared House',
          inviteCode: 'XYZ98765',
          settings: expect.objectContaining({
            inviteCodeExpiresAt: expect.any(String),
            inviteCodeCreatedAt: expect.any(String),
          }),
          members: {
            create: {
              userId: 'user-456',
              role: Role.MEMBER,
            },
          },
        },
        include: { members: true },
      });
      expect(result.members[0].role).toBe(Role.MEMBER);
    });

    it('should verify inviteCode generates unique 8-character codes', async () => {
      const mockHousehold = {
        householdId: 'household-789',
        name: 'Test House',
        inviteCode: 'UNIQUE12',
        settings: {},
        createdAt: new Date('2025-11-05'),
        members: [],
      };

      vi.mocked(nanoid).mockReturnValue('UNIQUE12');
      vi.mocked(prisma.household.create).mockResolvedValue(mockHousehold);

      await HouseholdRepository.create('Test House', 'user-789');

      expect(nanoid).toHaveBeenCalledWith(8);
      expect(mockHousehold.inviteCode).toHaveLength(8);
    });
  });

  describe('getHouseholdByInviteCode', () => {
    it('should return household when found or null when not found', async () => {
      const mockHousehold = {
        householdId: 'household-123',
        name: 'Found Household',
        inviteCode: 'FOUND123',
        settings: {},
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(prisma.household.findUnique).mockResolvedValue(mockHousehold);
      const result = await HouseholdRepository.getHouseholdByInviteCode('FOUND123');

      expect(prisma.household.findUnique).toHaveBeenCalledWith({
        where: { inviteCode: 'FOUND123' },
      });
      expect(result).toEqual(mockHousehold);

      vi.mocked(prisma.household.findUnique).mockResolvedValue(null);
      const notFound = await HouseholdRepository.getHouseholdByInviteCode('NOTFOUND');
      expect(notFound).toBeNull();
    });
  });

  describe('getHouseholdsByUser', () => {
    it('should return all households with members and user details', async () => {
      const mockHouseholds = [
        {
          householdId: 'household-1',
          name: 'Household 1',
          inviteCode: 'CODE1111',
          settings: {},
          createdAt: new Date('2025-11-05'),
          members: [
            {
              householdMemberId: 'member-1',
              userId: 'user-123',
              householdId: 'household-1',
              role: Role.ADMIN,
              user: {
                userId: 'user-123',
                name: 'Alice',
                email: 'alice@example.com',
              },
            },
          ],
        },
        {
          householdId: 'household-2',
          name: 'Household 2',
          inviteCode: 'CODE2222',
          settings: {},
          createdAt: new Date('2025-11-05'),
          members: [
            {
              householdMemberId: 'member-2',
              userId: 'user-123',
              householdId: 'household-2',
              role: Role.MEMBER,
              user: {
                userId: 'user-123',
                name: 'Alice',
                email: 'alice@example.com',
              },
            },
          ],
        },
      ];

      vi.mocked(prisma.household.findMany).mockResolvedValue(mockHouseholds);

      const result = await HouseholdRepository.getHouseholdsByUser('user-123');

      expect(prisma.household.findMany).toHaveBeenCalledWith({
        where: { members: { some: { userId: 'user-123' } } },
        include: {
          members: {
            include: {
              user: {
                select: {
                  userId: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });
      expect(result).toHaveLength(2);
      expect(result[0].members[0].user.name).toBe('Alice');
    });
  });

  describe('getHouseholdById', () => {
    it('should return household when found or null when not found', async () => {
      const mockHousehold = {
        householdId: 'household-123',
        name: 'Test Household',
        inviteCode: 'TEST1234',
        settings: {},
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(prisma.household.findFirst).mockResolvedValue(mockHousehold);
      const result = await HouseholdRepository.getHouseholdById('household-123');

      expect(prisma.household.findFirst).toHaveBeenCalledWith({
        where: { householdId: 'household-123' },
      });
      expect(result).toEqual(mockHousehold);

      vi.mocked(prisma.household.findFirst).mockResolvedValue(null);
      const notFound = await HouseholdRepository.getHouseholdById('non-existent');
      expect(notFound).toBeNull();
    });
  });

  describe('findNamesLikeByUser', () => {
    it('should find households with similar names for ADMIN users', async () => {
      const mockHouseholds = [
        { name: 'My House' },
        { name: 'My House (2)' },
        { name: 'My House (3)' },
      ] as any;

      vi.mocked(prisma.household.findMany).mockResolvedValue(mockHouseholds);

      const result = await HouseholdRepository.findNamesLikeByUser('user-123', 'My House');

      expect(prisma.household.findMany).toHaveBeenCalledWith({
        where: {
          members: { some: { userId: 'user-123', role: Role.ADMIN } },
          OR: [{ name: 'My House' }, { name: { startsWith: 'My House (' } }],
        },
        select: { name: true },
      });
      expect(result).toHaveLength(3);
      expect(result[0].name).toBe('My House');
      expect(result[1].name).toBe('My House (2)');
    });
  });

  describe('delete', () => {
    it('should delete household with cascade in transaction', async () => {
      const householdId = 'household-123';
      const household = {
        householdId,
        name: 'Deleted Household',
        inviteCode: 'DEL12345',
        settings: null,
        createdAt: new Date(),
      };
      vi.mocked(prisma.shoppingCart.deleteMany).mockResolvedValue({ count: 2 });
      vi.mocked(prisma.settlement.deleteMany).mockResolvedValue({ count: 1 });
      vi.mocked(prisma.household.delete).mockResolvedValue(household);

      const result = await HouseholdRepository.delete(householdId);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.shoppingCart.deleteMany).toHaveBeenCalledWith({
        where: { householdId },
      });
      expect(prisma.settlement.deleteMany).toHaveBeenCalledWith({
        where: { householdId },
      });
      expect(prisma.household.delete).toHaveBeenCalledWith({
        where: { householdId },
      });
      expect(result).toHaveLength(8);
      expect(result.slice(-3)).toEqual([{ count: 2 }, { count: 1 }, household]);
    });

    it('should rollback transaction if any deletion fails', async () => {
      const householdId = 'household-456';
      const error = new Error('Foreign key constraint failed');

      vi.mocked(prisma.$transaction).mockRejectedValue(error);

      await expect(HouseholdRepository.delete(householdId)).rejects.toThrow(
        'Foreign key constraint failed'
      );

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });
});
