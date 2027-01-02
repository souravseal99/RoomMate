import { randomUUID } from 'node:crypto';
import { request as playwrightRequest, type APIRequestContext } from '@playwright/test';

export const API_BASE_URL = process.env.E2E_API_URL || 'http://localhost:5000';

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

export function authHeaders(user: AuthedApiUser): Record<string, string> {
  return {
    Authorization: `Bearer ${user.accessToken}`,
    'X-Session-Id': user.sessionId,
    'X-CSRF-Token': user.csrfToken,
  };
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

export async function markOnboardingCompletedViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser
): Promise<void> {
  await user.api.patch('/user/preferences', {
    headers: authHeaders(user),
    data: {
      theme: 'bento-terracotta',
      language: 'en',
      currency: 'INR',
      onboardingCompleted: true,
    },
  });
}
