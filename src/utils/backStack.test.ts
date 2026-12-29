import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackStack } from './backStack';

test('back closes the most recently opened layer first', () => {
  const stack = createBackStack();
  const calls: string[] = [];
  stack.push(() => calls.push('section'));
  const removeMenu = stack.push(() => calls.push('menu'));
  assert.equal(stack.handleBack(), true);
  removeMenu();
  assert.equal(stack.handleBack(), true);
  assert.deepEqual(calls, ['menu', 'section']);
});

test('back is not handled when nothing is open, so the app can minimize', () => {
  const stack = createBackStack();
  const remove = stack.push(() => {});
  remove();
  remove();
  assert.equal(stack.handleBack(), false);
});
