import test from 'node:test';
import assert from 'node:assert/strict';
import { followToday, msUntilTomorrow } from './today';

test('waits exactly until local midnight', () => {
  assert.equal(msUntilTomorrow(new Date(2026, 11, 29, 23, 59, 30)), 30_000);
  assert.equal(msUntilTomorrow(new Date(2026, 11, 31, 0, 0, 0)), 86_400_000);
});

test('a date field left on today moves to the new day', () => {
  assert.equal(followToday('2026-12-29', '2026-12-29', '2026-12-30'), '2026-12-30');
});

test('a date the user picked is not changed when the day turns', () => {
  assert.equal(followToday('2027-01-15', '2026-12-29', '2026-12-30'), '2027-01-15');
});
