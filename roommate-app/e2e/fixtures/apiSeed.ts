import { randomUUID } from 'node:crypto';
import { request as playwrightRequest, type APIRequestContext } from '@playwright/test';

const API_BASE_URL = process.env.E2E_API_URL || 'http://localhost:5000';

export interface TestUserCredentials {
  name: string;
  email: string;
  password: string;
}

export interface AuthedApiUser extends TestUserCredentials {
  userId: string;
  accessToken: string;
  csrfToken: string;
  sessionId: string;
  api: APIRequestContext;
  dispose: () => Promise<void>;
}

export function buildTestUser(label: string): TestUserCredentials {
  const shortId = randomUUID().slice(0, 8);
  return {
    name: `QA ${label} ${shortId}`,
    email: `qa-${label.toLowerCase()}-${shortId}@example.com`,
    password: `QaPass!${shortId}`,
  };
}

async function fetchCsrf(api: APIRequestContext, sessionId: string): Promise<string> {
  const res = await api.get('/auth/csrf-token', {
    headers: { 'X-Session-Id': sessionId },
  });
  if (!res.ok()) {
    throw new Error(`Failed to fetch CSRF token: ${res.status()}`);
  }
  const body = await res.json();
  return body.csrfToken as string;
}

export async function registerUserViaApi(
  _unused: APIRequestContext,
  label: string
): Promise<AuthedApiUser> {
  const api = await playwrightRequest.newContext({ baseURL: API_BASE_URL });
  const creds = buildTestUser(label);
  const sessionId = randomUUID();
  const csrfToken = await fetchCsrf(api, sessionId);

  const registerRes = await api.post('/auth/register', {
    headers: {
      'X-Session-Id': sessionId,
      'X-CSRF-Token': csrfToken,
    },
    data: creds,
  });
  if (!registerRes.ok()) {
    const errText = await registerRes.text();
    await api.dispose();
    throw new Error(`Register failed (${registerRes.status()}): ${errText}`);
  }
  const body = await registerRes.json();
  const userData = body?.data?.user ?? body?.data;
  const accessToken = body?.data?.accessToken ?? '';

  if (!accessToken) {
    const loginRes = await api.post('/auth/login', {
      headers: { 'X-Session-Id': sessionId, 'X-CSRF-Token': csrfToken },
      data: { email: creds.email, password: creds.password },
    });
    if (!loginRes.ok()) {
      const errText = await loginRes.text();
      await api.dispose();
      throw new Error(`Login after register failed (${loginRes.status()}): ${errText}`);
    }
    const loginBody = await loginRes.json();
    const loginData = loginBody?.data;
    return {
      ...creds,
      userId: loginData?.userId ?? userData?.userId,
      accessToken: loginData?.accessToken,
      csrfToken,
      sessionId,
      api,
      dispose: () => api.dispose(),
    };
  }

  return {
    ...creds,
    userId: userData?.userId,
    accessToken,
    csrfToken,
    sessionId,
    api,
    dispose: () => api.dispose(),
  };
}

export async function createHouseholdViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  name: string
): Promise<{ householdId: string; joinCode: string }> {
  const res = await user.api.post('/household/create', {
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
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
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
  });
  if (!res.ok()) {
    throw new Error(`Join household failed (${res.status()}): ${await res.text()}`);
  }
}

export async function markOnboardingCompletedViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser
): Promise<void> {
  await user.api.patch('/user/preferences', {
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
    data: {
      theme: 'bento-terracotta',
      language: 'en',
      currency: 'INR',
      onboardingCompleted: true,
    },
  });
}

export async function createChoreViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  description: string,
  assignedToId: string
): Promise<string> {
  const res = await user.api.post('/chore/add', {
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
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
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
  });
  if (!res.ok()) {
    throw new Error(`Nudge chore failed (${res.status()}): ${await res.text()}`);
  }
}

export async function createExpenseViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  description: string,
  amount: number,
  sharedWith?: string[]
): Promise<string> {
  const res = await user.api.post('/expense/add', {
    headers: {
      Authorization: `Bearer ${user.accessToken}`,
      'X-Session-Id': user.sessionId,
      'X-CSRF-Token': user.csrfToken,
    },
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

export { API_BASE_URL };
