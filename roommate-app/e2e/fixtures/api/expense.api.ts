import type { APIRequestContext } from '@playwright/test';
import { authHeaders, type AuthedApiUser } from './auth.api';

export async function createExpenseViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  description: string,
  amount: number,
  sharedWith?: string[]
): Promise<string> {
  const res = await user.api.post('/expense/add', {
    headers: authHeaders(user),
    data: {
      householdId,
      description,
      amount,
      ...(sharedWith ? { sharedWith } : {}),
    },
  });
  if (!res.ok()) {
    throw new Error(`Create expense failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  return (body?.data?.expenseId ?? body?.data?.expense?.expenseId) as string;
}
