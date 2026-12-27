import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { KitchenTableService } from '@src/households/kitchenTable.service';
import { HouseholdRepository } from '@src/households/household.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { UserRepo } from '@src/users/user.repo';
import { makeKitchenTableState, makeMembership, makeUser } from './household.factories';
import type { KitchenTableState } from '@src/households/household.types';

vi.mock('@src/households/household.repo', () => ({
  HouseholdRepository: {
    getKitchenTable: vi.fn(),
    updateKitchenTable: vi.fn(),
  },
}));

vi.mock('@src/household-members/householdMember.repo', () => ({
  HouseholdMemberRepo: {
    isExistingUser: vi.fn(),
  },
}));

vi.mock('@src/users/user.repo', () => ({
  UserRepo: {
    getUserById: vi.fn(),
  },
}));

describe('KitchenTableService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('get', () => {
    it('should return 403 when caller is not a household member', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      // Act
      const result = await KitchenTableService.get('hh-1', 'user-outsider');

      // Assert
      expect(result.status).toBe(StatusCodes.FORBIDDEN);
      expect(HouseholdRepository.getKitchenTable).not.toHaveBeenCalled();
    });

    it('should normalize legacy single-meal object when activeMode is missing', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue({
        dishName: 'Pasta',
        broadcastAt: '2026-01-01T18:00:00.000Z',
      });

      // Act
      const result = await KitchenTableService.get('hh-1', 'user-1');
      const data = result.data as { kitchenTable: KitchenTableState };

      // Assert
      expect(result.status).toBe(StatusCodes.OK);
      expect(data.kitchenTable.activeMode).toBe('CHEF');
      expect(data.kitchenTable.dishName).toBe('Pasta');
    });
  });

  describe('broadcast', () => {
    it('should return 400 when notice title is missing or whitespace', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(UserRepo.getUserById).mockResolvedValue(makeUser());
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue(null);

      // Act
      const result = await KitchenTableService.broadcast('hh-1', 'user-1', {
        mode: 'NOTICE',
        payload: { title: '   ' },
      });

      // Assert
      expect(result.status).toBe(StatusCodes.BAD_REQUEST);
      expect(HouseholdRepository.updateKitchenTable).not.toHaveBeenCalled();
    });

    it('should broadcast CHEF dinner with creator RSVP and clamp negative extraPlates', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(UserRepo.getUserById).mockResolvedValue(makeUser({ name: 'Taylor' }));
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue(null);
      vi.mocked(HouseholdRepository.updateKitchenTable).mockResolvedValue({});

      // Act
      const result = await KitchenTableService.broadcast('hh-1', 'user-1', {
        mode: 'CHEF',
        dishName: 'Tacos',
        extraPlates: -2,
      });
      const data = result.data as { kitchenTable: KitchenTableState };

      // Assert
      expect(result.status).toBe(StatusCodes.OK);
      expect(data.kitchenTable.activeMode).toBe('CHEF');
      expect(data.kitchenTable.meal?.dishName).toBe('Tacos');
      expect(data.kitchenTable.meal?.extraPlates).toBe(0);
      expect(data.kitchenTable.meal?.rsvps[0].userName).toBe('Taylor');
      expect(HouseholdRepository.updateKitchenTable).toHaveBeenCalledTimes(1);
    });
  });

  describe('toggleRsvp', () => {
    it('should return 404 when no active dinner broadcast exists', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue(makeKitchenTableState());

      // Act
      const result = await KitchenTableService.toggleRsvp('hh-1', 'user-1', true);

      // Assert
      expect(result.status).toBe(StatusCodes.NOT_FOUND);
    });

    it('should update existing RSVP entry instead of duplicating it', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(UserRepo.getUserById).mockResolvedValue(makeUser({ name: 'Alex' }));
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue(
        makeKitchenTableState({
          meal: {
            dishName: 'Curry',
            servingTime: '8:00 PM',
            extraPlates: 1,
            chefId: 'user-2',
            chefName: 'Jordan',
            broadcastAt: '2026-01-01T18:00:00.000Z',
            status: 'ACTIVE',
            rsvps: [
              {
                userId: 'user-1',
                userName: 'Alex',
                attending: false,
                note: 'Late',
                updatedAt: '2026-01-01T18:05:00.000Z',
              },
            ],
          },
        })
      );
      vi.mocked(HouseholdRepository.updateKitchenTable).mockResolvedValue({});

      // Act
      const result = await KitchenTableService.toggleRsvp('hh-1', 'user-1', true, 'On my way');
      const data = result.data as { kitchenTable: KitchenTableState };

      // Assert
      expect(result.status).toBe(StatusCodes.OK);
      expect(data.kitchenTable.meal?.rsvps).toHaveLength(1);
      expect(data.kitchenTable.meal?.rsvps[0].attending).toBe(true);
      expect(data.kitchenTable.meal?.rsvps[0].note).toBe('On my way');
    });
  });

  describe('acknowledgeNotice', () => {
    it('should keep notice acknowledgment idempotent for the same user', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());
      vi.mocked(UserRepo.getUserById).mockResolvedValue(makeUser({ name: 'Alex' }));
      vi.mocked(HouseholdRepository.getKitchenTable).mockResolvedValue(
        makeKitchenTableState({
          activeMode: 'NOTICE',
          notice: {
            noticeId: 'nt_1',
            title: 'Water off at 2 PM',
            urgency: 'URGENT',
            authorId: 'user-2',
            authorName: 'Jordan',
            broadcastAt: '2026-01-01T10:00:00.000Z',
            acknowledgments: [
              {
                userId: 'user-1',
                userName: 'Alex',
                acknowledgedAt: '2026-01-01T10:05:00.000Z',
              },
            ],
          },
        })
      );
      vi.mocked(HouseholdRepository.updateKitchenTable).mockResolvedValue({});

      // Act
      const result = await KitchenTableService.acknowledgeNotice('hh-1', 'user-1');
      const data = result.data as { kitchenTable: KitchenTableState };

      // Assert
      expect(result.status).toBe(StatusCodes.OK);
      expect(data.kitchenTable.notice?.acknowledgments).toHaveLength(1);
    });
  });

  describe('replyQna', () => {
    it('should return 400 when reply text is empty', async () => {
      // Arrange
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(makeMembership());

      // Act
      const result = await KitchenTableService.replyQna('hh-1', 'user-1', '   ');

      // Assert
      expect(result.status).toBe(StatusCodes.BAD_REQUEST);
      expect(HouseholdRepository.updateKitchenTable).not.toHaveBeenCalled();
    });
  });
});
