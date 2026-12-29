import assert from 'node:assert/strict';
import test from 'node:test';
import { getBudgetProgress } from '../src/utils/budgetProgress.ts';

test('reports budget usage and caps the progress bar when overspent', () => {
  assert.deepEqual(getBudgetProgress(25, 100), { percent: 25, progress: 25 });
  assert.deepEqual(getBudgetProgress(125, 100), { percent: 125, progress: 100 });
});

test('handles missing budgets and invalid or negative amounts', () => {
  for (const [spent, total] of [[20, 0], [20, -1], [NaN, 100], [20, Infinity], [-10, 100]]) {
    assert.deepEqual(getBudgetProgress(spent, total), { percent: 0, progress: 0 });
  }
});
