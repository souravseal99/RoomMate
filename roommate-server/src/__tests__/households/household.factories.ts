import { Household, HouseholdMember, Role, User } from '@generated/prisma/client';
import type { KitchenTableState, LedgerData } from '@src/households/household.types';

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    userId: 'user-1',
    name: 'Alex Roommate',
    email: 'alex@roommate.dev',
    password: 'hashed-password',
    preferences: {},
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

export function makeHousehold(overrides: Partial<Household> = {}): Household {
  return {
    householdId: 'hh-1',
    name: 'Beachside Villa',
    inviteCode: 'BEACH202',
    settings: {},
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

export function makeMembership(overrides: Partial<HouseholdMember> = {}): HouseholdMember {
  return {
    householdMemberId: 'member-1',
    userId: 'user-1',
    householdId: 'hh-1',
    role: Role.MEMBER,
    ...overrides,
  };
}

export function makeKitchenTableState(
  overrides: Partial<KitchenTableState> = {}
): KitchenTableState {
  return {
    activeMode: 'CHEF',
    updatedAt: '2026-01-01T12:00:00.000Z',
    ...overrides,
  };
}

export function makeLedgerData(overrides: Partial<LedgerData> = {}): LedgerData {
  return {
    expenses: [
      {
        expenseId: 'exp-1',
        description: 'Groceries',
        amount: 45,
        createdAt: new Date('2026-01-02T10:00:00.000Z'),
        paidBy: { name: 'Alex', email: 'alex@roommate.dev' },
      },
    ],
    settlements: [
      {
        settlementId: 'set-1',
        amount: 20,
        createdAt: new Date('2026-01-03T10:00:00.000Z'),
        fromUser: { name: 'Taylor', email: 'taylor@roommate.dev' },
        toUser: { name: 'Alex', email: 'alex@roommate.dev' },
      },
    ],
    chores: [
      {
        choreId: 'ch-1',
        description: 'Dishes',
        nextDue: new Date('2026-01-04T10:00:00.000Z'),
        completed: false,
        assignedTo: { name: 'Jordan', email: 'jordan@roommate.dev' },
      },
    ],
    ...overrides,
  };
}
