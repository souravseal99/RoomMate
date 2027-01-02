import type { APIRequestContext } from '@playwright/test';
import { authHeaders, type AuthedApiUser } from './auth.api';

export async function createChoreViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  description: string,
  assignedToId: string
): Promise<string> {
  const res = await user.api.post('/chore/add', {
    headers: authHeaders(user),
    data: {
      householdId,
      description,
      assignedToId,
      frequency: 'ONCE',
      nextDue: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    },
  });
  if (!res.ok()) {
    throw new Error(`Create chore failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  return (body?.data?.choreId ?? body?.data?.chore?.choreId) as string;
}

export async function nudgeChoreViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  choreId: string
): Promise<void> {
  const res = await user.api.post(`/chore/${choreId}/nudge`, {
    headers: authHeaders(user),
  });
  if (!res.ok()) {
    throw new Error(`Nudge chore failed (${res.status()}): ${await res.text()}`);
  }
}
