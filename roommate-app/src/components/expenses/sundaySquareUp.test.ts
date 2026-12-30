import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSquareUpMuteStore,
  isSundaySquareUpTime,
  localDateKey,
  pendingSquareUpCount,
  squareUpMuteKey,
} from './sundaySquareUp.ts';

const sunday = new Date(2026, 11, 27, 12);
const nextSunday = new Date(2027, 0, 3, 12);

describe('Sunday Square-Up schedule', () => {
  it('starts at noon on Sunday in the local time zone', () => {
    assert.equal(isSundaySquareUpTime(new Date(2026, 11, 27, 11, 59)), false);
    assert.equal(isSundaySquareUpTime(sunday), true);
    assert.equal(isSundaySquareUpTime(new Date(2026, 11, 27, 23, 59)), true);
    assert.equal(isSundaySquareUpTime(new Date(2026, 11, 28, 0)), false);
    assert.equal(isSundaySquareUpTime(new Date(2026, 11, 26, 18)), false);
    assert.equal(isSundaySquareUpTime(new Date(2026, 11, 30, 18)), false);
  });

  it('uses a local calendar date instead of a UTC date', () => {
    assert.equal(localDateKey(new Date(2026, 11, 27, 23, 59)), '2026-12-27');
    assert.equal(localDateKey(nextSunday), '2027-01-03');
  });

  it('only counts positive finite outstanding settlement routes', () => {
    assert.equal(pendingSquareUpCount(undefined), 0);
    assert.equal(pendingSquareUpCount([]), 0);
    assert.equal(
      pendingSquareUpCount([
        { amount: 10 },
        { amount: 4.25 },
        { amount: 0 },
        { amount: -1 },
        { amount: NaN },
        { amount: Infinity },
      ]),
      2
    );
  });
});

describe('Sunday Square-Up mute', () => {
  function makeStorage() {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
  }

  const key = squareUpMuteKey('user-a', 'home-a');
  const date = localDateKey(sunday);
  const later = localDateKey(nextSunday);

  it('persists across pages and reloads but expires the following Sunday', () => {
    const storage = makeStorage();
    const dashboard = createSquareUpMuteStore(() => storage);
    assert.equal(dashboard.isMuted(key, date), false);
    dashboard.mute(key, date);

    const expenses = createSquareUpMuteStore(() => storage);
    assert.equal(expenses.isMuted(key, date), true);
    assert.equal(expenses.isMuted(key, later), false);
    expenses.mute(key, later);
    assert.equal(storage.getItem(key), later);
  });

  it('isolates users and households, including IDs containing separators', () => {
    const storage = makeStorage();
    const store = createSquareUpMuteStore(() => storage);
    store.mute(key, date);
    assert.equal(store.isMuted(squareUpMuteKey('user-b', 'home-a'), date), false);
    assert.equal(store.isMuted(squareUpMuteKey('user-a', 'home-b'), date), false);
    assert.notEqual(squareUpMuteKey('a:b', 'c'), squareUpMuteKey('a', 'b:c'));
  });

  it('keeps the current session muted if storage access is blocked', () => {
    const store = createSquareUpMuteStore(() => {
      throw new Error('storage blocked');
    });
    assert.equal(store.isMuted(key, date), false);
    store.mute(key, date);
    assert.equal(store.isMuted(key, date), true);
    assert.equal(store.isMuted(key, later), false);
  });

  it('keeps the current session muted if saving fails', () => {
    const store = createSquareUpMuteStore(() => ({
      getItem: () => null,
      setItem: () => {
        throw new Error('quota exceeded');
      },
    }));
    store.mute(key, date);
    assert.equal(store.isMuted(key, date), true);
    assert.equal(store.isMuted(key, later), false);
  });
});
