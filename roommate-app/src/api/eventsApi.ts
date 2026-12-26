import api from '@/api/axios';

export interface StreamTokenResponse {
  streamToken: string;
  expiresInSeconds: number;
}

export const eventsApi = {
  getStreamToken: async (householdId: string): Promise<StreamTokenResponse> => {
    const res = await api.get(`/events/token/${encodeURIComponent(householdId)}`);
    return res.data?.data as StreamTokenResponse;
  },
};

export default eventsApi;
