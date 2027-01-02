import type { APIRequestContext } from '@playwright/test';
import { authHeaders, type AuthedApiUser } from './auth.api';

export async function createHouseholdViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  name: string
): Promise<{ householdId: string; joinCode: string }> {
  const res = await user.api.post('/household/create', {
    headers: authHeaders(user),
    data: {
      name,
      settings: { currency: 'INR' },
    },
  });
  if (!res.ok()) {
    throw new Error(`Create household failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  const household = body?.data?.household ?? body?.data;
  return {
    householdId: household.householdId,
    joinCode: household.joinCode || household.inviteCode,
  };
}

export async function joinHouseholdViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  joinCode: string
): Promise<void> {
  const res = await user.api.post(`/household/join/${encodeURIComponent(joinCode)}`, {
    headers: authHeaders(user),
  });
  if (!res.ok()) {
    throw new Error(`Join household failed (${res.status()}): ${await res.text()}`);
  }
}
