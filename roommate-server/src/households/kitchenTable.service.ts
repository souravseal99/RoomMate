import { StatusCodes } from 'http-status-codes';
import { ApiResponse } from '@common/utils/ApiResponse';
import { authorizeHouseholdMember } from '@common/utils/householdAuth';
import { HouseholdRepository } from '@src/households/household.repo';
import { UserRepo } from '@src/users/user.repo';
import type {
  KitchenTableBroadcastDto,
  KitchenTableMeal,
  KitchenTableNotice,
  KitchenTableQna,
  KitchenTableRsvp,
  KitchenTableState,
} from '@src/households/household.types';

function normalizeKitchenTable(rawData: KitchenTableState): KitchenTableState {
  if (!rawData.activeMode && rawData.dishName) {
    return {
      activeMode: 'CHEF',
      meal: rawData as KitchenTableMeal,
      ...rawData,
      updatedAt: rawData.broadcastAt || new Date().toISOString(),
    };
  }
  return rawData;
}

async function getAuthorName(userId: string): Promise<string> {
  const user = await UserRepo.getUserById(userId);
  return user?.name || 'Roommate';
}

export class KitchenTableService {
  static async get(householdId: string, userId: string) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    const rawData = await HouseholdRepository.getKitchenTable(householdId);
    if (!rawData) {
      return ApiResponse.success({ kitchenTable: null }, 'Kitchen table retrieved successfully');
    }

    return ApiResponse.success(
      { kitchenTable: normalizeKitchenTable(rawData) },
      'Kitchen table retrieved successfully'
    );
  }

  static async broadcast(householdId: string, userId: string, dto: KitchenTableBroadcastDto) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    const authorName = await getAuthorName(userId);
    const rawData = (await HouseholdRepository.getKitchenTable(householdId)) || {};
    const baseKitchenTable: KitchenTableState = rawData.activeMode
      ? rawData
      : rawData.dishName
        ? { activeMode: 'CHEF', meal: rawData as KitchenTableMeal }
        : {};

    const mode = dto.mode || 'CHEF';

    if (mode === 'NOTICE') {
      const noticeTitle = dto.payload?.title || dto.dishName;
      if (!noticeTitle || typeof noticeTitle !== 'string' || !noticeTitle.trim()) {
        return ApiResponse.error('Notice title is required', StatusCodes.BAD_REQUEST);
      }

      const newNotice: KitchenTableNotice = {
        noticeId: `nt_${Date.now()}`,
        title: noticeTitle.trim(),
        urgency: dto.payload?.urgency || 'GENERAL',
        authorId: userId,
        authorName,
        broadcastAt: new Date().toISOString(),
        acknowledgments: [
          { userId, userName: authorName, acknowledgedAt: new Date().toISOString() },
        ],
      };

      const updatedTable: KitchenTableState = {
        ...baseKitchenTable,
        activeMode: 'NOTICE',
        notice: newNotice,
        updatedAt: new Date().toISOString(),
      };

      await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
      return ApiResponse.success(
        { kitchenTable: updatedTable },
        'Notice broadcasted successfully',
        StatusCodes.OK
      );
    }

    if (mode === 'QNA') {
      const questionText = dto.payload?.question || dto.dishName;
      if (!questionText || typeof questionText !== 'string' || !questionText.trim()) {
        return ApiResponse.error('Question text is required', StatusCodes.BAD_REQUEST);
      }

      const newQna: KitchenTableQna = {
        qnaId: `qna_${Date.now()}`,
        question: questionText.trim(),
        category: dto.payload?.category || 'General',
        authorId: userId,
        authorName,
        broadcastAt: new Date().toISOString(),
        replies: [],
      };

      const updatedTable: KitchenTableState = {
        ...baseKitchenTable,
        activeMode: 'QNA',
        qna: newQna,
        updatedAt: new Date().toISOString(),
      };

      await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
      return ApiResponse.success(
        { kitchenTable: updatedTable },
        'Question broadcasted successfully',
        StatusCodes.OK
      );
    }

    const dishName = dto.payload?.dishName || dto.dishName;
    if (!dishName || typeof dishName !== 'string' || !dishName.trim()) {
      return ApiResponse.error('Dish name is required', StatusCodes.BAD_REQUEST);
    }

    const servingTime = (dto.payload?.servingTime || dto.servingTime)?.trim() || '8:00 PM';
    const rawPlates =
      dto.payload?.extraPlates !== undefined ? dto.payload.extraPlates : dto.extraPlates;
    const extraPlates = typeof rawPlates === 'number' ? Math.max(0, rawPlates) : 0;

    const newMeal: KitchenTableMeal = {
      dishName: dishName.trim(),
      servingTime,
      extraPlates,
      chefId: userId,
      chefName: authorName,
      broadcastAt: new Date().toISOString(),
      status: 'ACTIVE',
      rsvps: [
        {
          userId,
          userName: authorName,
          attending: true,
          note: 'Chef (Preparing)',
          updatedAt: new Date().toISOString(),
        },
      ],
    };

    const updatedTable: KitchenTableState = {
      ...baseKitchenTable,
      activeMode: 'CHEF',
      meal: newMeal,
      ...newMeal,
      updatedAt: new Date().toISOString(),
    };

    await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
    return ApiResponse.success(
      { kitchenTable: updatedTable },
      'Dinner broadcasted successfully',
      StatusCodes.OK
    );
  }

  static async toggleRsvp(householdId: string, userId: string, attending: boolean, note?: string) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    const currentData = await HouseholdRepository.getKitchenTable(householdId);
    const meal =
      currentData?.meal || (currentData?.dishName ? (currentData as KitchenTableMeal) : null);

    if (!meal || meal.status !== 'ACTIVE') {
      return ApiResponse.error('No active dinner broadcast found', StatusCodes.NOT_FOUND);
    }

    const userName = await getAuthorName(userId);
    const rsvps: KitchenTableRsvp[] = Array.isArray(meal.rsvps) ? [...meal.rsvps] : [];
    const existingIndex = rsvps.findIndex((r) => r.userId === userId);
    const rsvpEntry: KitchenTableRsvp = {
      userId,
      userName,
      attending: Boolean(attending),
      note: note || (attending ? 'Attending' : "Can't make it"),
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      rsvps[existingIndex] = rsvpEntry;
    } else {
      rsvps.push(rsvpEntry);
    }

    const updatedMeal: KitchenTableMeal = { ...meal, rsvps };
    const updatedTable: KitchenTableState = currentData?.activeMode
      ? { ...currentData, meal: updatedMeal, updatedAt: new Date().toISOString() }
      : {
          ...updatedMeal,
          activeMode: 'CHEF',
          meal: updatedMeal,
          updatedAt: new Date().toISOString(),
        };

    await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
    return ApiResponse.success(
      { kitchenTable: updatedTable },
      'RSVP updated successfully',
      StatusCodes.OK
    );
  }

  static async acknowledgeNotice(householdId: string, userId: string) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    const currentData = await HouseholdRepository.getKitchenTable(householdId);
    if (!currentData?.notice) {
      return ApiResponse.error('No active house notice found', StatusCodes.NOT_FOUND);
    }

    const userName = await getAuthorName(userId);
    const acks = Array.isArray(currentData.notice.acknowledgments)
      ? [...currentData.notice.acknowledgments]
      : [];

    if (!acks.some((a) => a.userId === userId)) {
      acks.push({ userId, userName, acknowledgedAt: new Date().toISOString() });
    }

    const updatedTable: KitchenTableState = {
      ...currentData,
      notice: { ...currentData.notice, acknowledgments: acks },
      updatedAt: new Date().toISOString(),
    };

    await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
    return ApiResponse.success(
      { kitchenTable: updatedTable },
      'Notice acknowledged',
      StatusCodes.OK
    );
  }

  static async replyQna(householdId: string, userId: string, text: string) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return ApiResponse.error('Reply text is required', StatusCodes.BAD_REQUEST);
    }

    const currentData = await HouseholdRepository.getKitchenTable(householdId);
    if (!currentData?.qna) {
      return ApiResponse.error('No active question found', StatusCodes.NOT_FOUND);
    }

    const userName = await getAuthorName(userId);
    const replies = Array.isArray(currentData.qna.replies) ? [...currentData.qna.replies] : [];

    replies.push({
      replyId: `rep_${Date.now()}`,
      userId,
      userName,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });

    const updatedTable: KitchenTableState = {
      ...currentData,
      qna: { ...currentData.qna, replies },
      updatedAt: new Date().toISOString(),
    };

    await HouseholdRepository.updateKitchenTable(householdId, updatedTable);
    return ApiResponse.success(
      { kitchenTable: updatedTable },
      'Reply posted successfully',
      StatusCodes.OK
    );
  }
}
