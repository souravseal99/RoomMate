import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CircuitBreaker, CircuitState } from '@common/middlewares/rate-limiter/circuitBreaker';

describe('CircuitBreaker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should start in CLOSED state and allow requests', () => {
    // Arrange
    const breaker = new CircuitBreaker();

    // Act & Assert
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
    expect(breaker.isOpen()).toBe(false);
  });

  it('should trip to OPEN after reaching failure threshold', () => {
    // Arrange
    const breaker = new CircuitBreaker({ failureThreshold: 3, cooldownPeriodMs: 10000 });

    // Act
    breaker.recordFailure();
    breaker.recordFailure();
    expect(breaker.isOpen()).toBe(false);

    breaker.recordFailure();

    // Assert
    expect(breaker.getState()).toBe(CircuitState.OPEN);
    expect(breaker.isOpen()).toBe(true);
  });

  it('should transition from OPEN to HALF_OPEN after cooldown elapses', () => {
    // Arrange
    const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownPeriodMs: 5000 });
    breaker.recordFailure();
    breaker.recordFailure();
    expect(breaker.isOpen()).toBe(true);

    // Act
    vi.advanceTimersByTime(5001);
    const openAfterCooldown = breaker.isOpen();

    // Assert
    expect(openAfterCooldown).toBe(false);
    expect(breaker.getState()).toBe(CircuitState.HALF_OPEN);
  });

  it('should reset to CLOSED and clear failures on recordSuccess', () => {
    // Arrange
    const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownPeriodMs: 5000 });
    breaker.recordFailure();
    breaker.recordFailure();
    expect(breaker.getState()).toBe(CircuitState.OPEN);

    // Act
    breaker.recordSuccess();

    // Assert
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
    expect(breaker.isOpen()).toBe(false);
  });
});
