import { describe, it, expect } from 'vitest';
import { computePunchcardMetrics, type PunchcardChoreInput } from '@src/chore/punchcardMetrics';

function makeChore(overrides: Partial<PunchcardChoreInput> = {}): PunchcardChoreInput {
  return {
    choreId: 'chore-1',
    description: 'Take out trash',
    priority: 'MEDIUM',
    frequency: 'DAILY',
    completed: false,
    completedAt: null,
    nextDue: new Date('2026-01-07T12:00:00.000Z'), // Wednesday
    assignedTo: { name: 'Alex' },
    ...overrides,
  };
}

describe('computePunchcardMetrics', () => {
  const fixedNow = new Date('2026-01-07T15:00:00.000Z'); // Wednesday

  it('should return safe empty defaults when there are no chores', () => {
    // Act
    const result = computePunchcardMetrics([], fixedNow);

    // Assert
    expect(result.streak).toEqual({ streakDays: 0, streakLabel: 'House Streak' });
    expect(result.rhythm.rhythmPercent).toBe(0);
    expect(result.rhythm.weekDays).toHaveLength(7);
    expect(result.activeChore).toBeNull();
    expect(result.nextChore).toBeNull();
    expect(result.recentCompletedChore).toBeNull();
    expect(result.nextRotationNote).toBeNull();
  });

  it('should prioritize HIGH priority incomplete chores as activeChore', () => {
    // Arrange
    const chores = [
      makeChore({
        choreId: 'low',
        description: 'Water plants',
        priority: 'LOW',
        nextDue: new Date('2026-01-07T09:00:00.000Z'),
      }),
      makeChore({
        choreId: 'high',
        description: 'Deep clean kitchen',
        priority: 'HIGH',
        nextDue: new Date('2026-01-08T09:00:00.000Z'),
        assignedTo: { name: 'Taylor' },
      }),
    ];

    // Act
    const result = computePunchcardMetrics(chores, fixedNow);

    // Assert
    expect(result.activeChore?.choreId).toBe('high');
    expect(result.activeChore?.assignedToName).toBe('Taylor');
    expect(result.nextChore?.choreId).toBe('low');
    expect(result.nextRotationNote?.description).toBe('Water plants');
  });

  it('should compute consecutive streak across completed days and rest days', () => {
    // Arrange
    const chores = [
      makeChore({
        choreId: 'today',
        completed: true,
        completedAt: new Date('2026-01-07T10:00:00.000Z'),
        nextDue: new Date('2026-01-07T10:00:00.000Z'),
      }),
      makeChore({
        choreId: 'two-days-ago',
        completed: true,
        completedAt: new Date('2026-01-05T10:00:00.000Z'),
        nextDue: new Date('2026-01-05T10:00:00.000Z'),
      }),
    ];

    // Act
    const result = computePunchcardMetrics(chores, fixedNow);

    // Assert
    expect(result.streak.streakDays).toBe(2);
    expect(result.streak.streakLabel).toBe('2-Day Streak');
  });

  it('should classify week day statuses accurately (missed, completed, today-done, upcoming)', () => {
    // Arrange
    const chores = [
      makeChore({
        choreId: 'mon-done',
        completed: true,
        completedAt: new Date('2026-01-05T09:00:00.000Z'),
        nextDue: new Date('2026-01-05T09:00:00.000Z'),
      }),
      makeChore({
        choreId: 'tue-missed',
        completed: false,
        nextDue: new Date('2026-01-06T09:00:00.000Z'),
      }),
      makeChore({
        choreId: 'wed-done',
        completed: true,
        completedAt: new Date('2026-01-07T09:00:00.000Z'),
        nextDue: new Date('2026-01-07T09:00:00.000Z'),
      }),
      makeChore({
        choreId: 'thu-upcoming',
        completed: false,
        nextDue: new Date('2026-01-08T09:00:00.000Z'),
      }),
    ];

    // Act
    const result = computePunchcardMetrics(chores, fixedNow);
    const statuses = result.rhythm.weekDays.map((d) => d.status);

    // Assert (Mon..Sun)
    expect(statuses).toEqual([
      'completed',
      'missed',
      'today-done',
      'upcoming',
      'rest',
      'rest',
      'rest',
    ]);
    expect(result.rhythm.rhythmPercent).toBe(50);
  });
});
