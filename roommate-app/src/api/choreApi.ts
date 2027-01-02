import axiosInstance from './axios';
import type { ChoreItem, ChoreToggleResponse, DutyPunchcardData } from '@/types/choreTypes';

export const choreApi = {
  getChoresByHousehold: async (householdId: string): Promise<ChoreItem[]> => {
    const response = await axiosInstance.get<{ data?: ChoreItem[] } | ChoreItem[]>(
      `/chore/household/${householdId}`
    );
    return (response as { data: ChoreItem[] }).data || (response as ChoreItem[]);
  },

  getPunchcardMetrics: async (householdId: string): Promise<DutyPunchcardData> => {
    const response = await axiosInstance.get<{ data?: DutyPunchcardData } | DutyPunchcardData>(
      `/chore/household/${householdId}/punchcard`
    );
    return (response as { data: DutyPunchcardData }).data || (response as DutyPunchcardData);
  },

  nudgeChore: async (choreId: string) => {
    const response = await axiosInstance.post<{ data?: any; message?: string } | any>(
      `/chore/${choreId}/nudge`
    );
    return response?.data || response;
  },

  createChore: async (chore: Partial<ChoreItem>): Promise<ChoreItem> => {
    const response = await axiosInstance.post<{ data?: ChoreItem } | ChoreItem>(
      '/chore/add',
      chore
    );
    return (response as { data: ChoreItem }).data || (response as ChoreItem);
  },

  updateChore: async (
    choreId: string,
    updates: Partial<ChoreItem>
  ): Promise<ChoreToggleResponse> => {
    const response = await axiosInstance.post<{ data?: ChoreToggleResponse } | ChoreToggleResponse>(
      `/chore/update/${choreId}`,
      updates
    );
    return (response as { data: ChoreToggleResponse }).data || (response as ChoreToggleResponse);
  },

  deleteChore: async (choreId: string) => {
    const response = await axiosInstance.delete(`/chore/${choreId}`);
    return response;
  },
};
