import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  OAuthStateStore,
  OAUTH_HANDOFF_TTL_SECONDS,
  OAUTH_STATE_TTL_SECONDS,
} from '@src/auth/oauth/oauthStateStore';
import { getRedisClient } from '@common/utils/redis';

vi.mock('@common/utils/redis', () => ({
  getRedisClient: vi.fn(),
}));

describe('OAuthStateStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    OAuthStateStore._clearMemoryStore();
    vi.mocked(getRedisClient).mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and consumes OAuth state only once (single-use)', async () => {
    const payload = {
      provider: 'google' as const,
      codeVerifier: 'verifier-123',
      nonce: 'nonce-123',
      rememberMe: true,
    };

    await OAuthStateStore.saveState('state-abc', payload);

    const first = await OAuthStateStore.consumeState('state-abc');
    const second = await OAuthStateStore.consumeState('state-abc');

    expect(first).toEqual(payload);
    expect(second).toBeNull();
  });

  it('returns null for expired OAuth state', async () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);

    await OAuthStateStore.saveState('state-exp', {
      provider: 'github',
      codeVerifier: 'verifier',
      rememberMe: false,
    });

    vi.setSystemTime(now + OAUTH_STATE_TTL_SECONDS * 1000 + 1);
    const result = await OAuthStateStore.consumeState('state-exp');
    expect(result).toBeNull();
  });

  it('stores and consumes 60s handoff code only once', async () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);

    await OAuthStateStore.saveHandoff('handoff-1', { userId: 'user-1', rememberMe: false });
    expect(await OAuthStateStore.consumeHandoff('handoff-1')).toEqual({
      userId: 'user-1',
      rememberMe: false,
    });
    expect(await OAuthStateStore.consumeHandoff('handoff-1')).toBeNull();

    await OAuthStateStore.saveHandoff('handoff-2', { userId: 'user-2', rememberMe: true });
    vi.setSystemTime(now + OAUTH_HANDOFF_TTL_SECONDS * 1000 + 1);
    expect(await OAuthStateStore.consumeHandoff('handoff-2')).toBeNull();
  });

  it('uses Redis set EX and atomic getdel when Redis client is ready', async () => {
    const mockSet = vi.fn().mockResolvedValue('OK');
    const mockGetDel = vi
      .fn()
      .mockResolvedValue(JSON.stringify({ userId: 'user-redis', rememberMe: true }));
    vi.mocked(getRedisClient).mockReturnValue({
      status: 'ready',
      set: mockSet,
      getdel: mockGetDel,
    } as never);

    await OAuthStateStore.saveHandoff('code-redis', { userId: 'user-redis', rememberMe: true });
    const consumed = await OAuthStateStore.consumeHandoff('code-redis');

    expect(mockSet).toHaveBeenCalledWith(
      'oauth:handoff:code-redis',
      JSON.stringify({ userId: 'user-redis', rememberMe: true }),
      'EX',
      OAUTH_HANDOFF_TTL_SECONDS
    );
    expect(mockGetDel).toHaveBeenCalledWith('oauth:handoff:code-redis');
    expect(consumed).toEqual({ userId: 'user-redis', rememberMe: true });
  });
});
