import api from '@/api/axios';
import type { NotificationsListResponse } from '@/types/notificationTypes';

export const notificationApi = {
  list: async (limit = 20): Promise<NotificationsListResponse> => {
    const response = await api.get<{ message: string; data: NotificationsListResponse }>(
      `/notifications?limit=${limit}`
    );
    return response.data ?? { items: [], unreadCount: 0 };
  },

  markRead: async (
    notificationId: string
  ): Promise<{ notificationId: string; unreadCount: number }> => {
    const response = await api.patch(`/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllRead: async (): Promise<{ updatedCount: number; unreadCount: number }> => {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  },

  remove: async (
    notificationId: string
  ): Promise<{ notificationId: string; unreadCount: number }> => {
    const response = await api.delete(`/notifications/${notificationId}`);
    return response.data;
  },

  sendPaymentNudge: async (payload: {
    householdId: string;
    recipientId: string;
    amount?: number;
  }) => {
    return api.post('/notifications/payment-nudge', payload);
  },
};
