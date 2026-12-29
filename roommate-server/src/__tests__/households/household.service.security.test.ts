import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@generated/prisma/client';
import { StatusCodes } from 'http-status-codes';
import { HouseholdService } from '@src/households/household.service';
import { HouseholdRepository } from '@src/households/household.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { makeHousehold, makeMembership } from './household.factories';

vi.mock('@src/households/household.repo');
vi.mock('@src/household-members/householdMember.repo');

describe('HouseholdService Security & RBAC (HB1-HB2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('update (HB1)', () => {
    it('rejects with 400 when householdId is empty', async () => {
      const res = await HouseholdService.update('user-1', '', { name: 'New Name' });

      expect(res.status).toBe(StatusCodes.BAD_REQUEST);
      expect(HouseholdRepository.update).not.toHaveBeenCalled();
    });

    it('rejects with 403 when caller is not a member of the household', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const res = await HouseholdService.update('outsider', 'hh-1', { name: 'Hacked' });

      expect(res.status).toBe(StatusCodes.FORBIDDEN);
      expect(HouseholdRepository.update).not.toHaveBeenCalled();
    });

    it('rejects with 403 when caller is a non-admin member', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(
        makeMembership({ role: Role.MEMBER })
      );

      const res = await HouseholdService.update('user-1', 'hh-1', { name: 'Renamed' });

      expect(res.status).toBe(StatusCodes.FORBIDDEN);
      expect(HouseholdRepository.update).not.toHaveBeenCalled();
    });

    it('updates household settings when caller is an admin', async () => {
      const updated = makeHousehold({ name: 'Renamed Villa' });
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(
        makeMembership({ role: Role.ADMIN })
      );
      vi.mocked(HouseholdRepository.update).mockResolvedValue(updated);

      const res = await HouseholdService.update('user-1', 'hh-1', { name: 'Renamed Villa' });

      expect(res.status).toBe(StatusCodes.OK);
      expect(HouseholdRepository.update).toHaveBeenCalledWith('hh-1', { name: 'Renamed Villa' });
      expect(res.data).toEqual({ household: updated });
    });
  });

  describe('delete fail-closed authorization (HB2)', () => {
    it('rejects with 401 when userId is missing or whitespace', async () => {
      const resUndefined = await HouseholdService.delete('hh-1', undefined);
      const resEmpty = await HouseholdService.delete('hh-1', '   ');

      expect(resUndefined.status).toBe(StatusCodes.UNAUTHORIZED);
      expect(resEmpty.status).toBe(StatusCodes.UNAUTHORIZED);
      expect(HouseholdRepository.delete).not.toHaveBeenCalled();
    });
  });
});
