import { describe, it, expect } from 'vitest';
import { createSecureToken, revokeToken, sessionsMap } from '../server/middleware/authMiddleware.js';

describe('Auth Session Engine', () => {
  it('should generate a secure token and store expiration', () => {
    const userId = 'u-test-user';
    const { token, expiresAt } = createSecureToken(userId);

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(16);
    expect(expiresAt).toBeGreaterThan(Date.now());

    const session = sessionsMap.get(token);
    expect(session?.userId).toBe(userId);
  });

  it('should revoke token upon logout', () => {
    const userId = 'u-test-user-2';
    const { token } = createSecureToken(userId);

    expect(sessionsMap.has(token)).toBe(true);

    revokeToken(token);
    expect(sessionsMap.has(token)).toBe(false);
  });
});
