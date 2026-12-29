import test from 'node:test';
import assert from 'node:assert/strict';
import type { PlannedReminder } from '../utils/reminders';
import { createReminderSync, type ReminderSyncDeps } from './reminderSync';

const reminder = (id: number): PlannedReminder => ({
  id, title: `r${id}`, body: '', atMs: id, section: 'tasks',
});

/** Behaves like the phone: remembers what is scheduled, and answers after a delay. */
function fakePhone(initial: number[] = []) {
  const scheduled = new Set(initial);
  const tick = () => new Promise((resolve) => setTimeout(resolve, 2));
  const deps: ReminderSyncDeps = {
    pendingIds: async () => {
      await tick();
      return [...scheduled];
    },
    cancel: async (ids) => {
      await tick();
      ids.forEach((id) => scheduled.delete(id));
    },
    schedule: async (reminders) => {
      await tick();
      reminders.forEach((r) => scheduled.add(r.id));
    },
  };
  return { deps, ids: () => [...scheduled].sort() };
}

test('the phone ends up with exactly the planned reminders', async () => {
  const phone = fakePhone([1, 2]);
  await createReminderSync(phone.deps)([reminder(2), reminder(3)]);
  assert.deepEqual(phone.ids(), [2, 3]);
});

test('turning reminders off removes all of them', async () => {
  const phone = fakePhone([1, 2]);
  await createReminderSync(phone.deps)([]);
  assert.deepEqual(phone.ids(), []);
});

test('quick changes one after another leave only the last plan', async () => {
  const phone = fakePhone();
  const sync = createReminderSync(phone.deps);
  await Promise.all([sync([reminder(1)]), sync([reminder(1), reminder(2)]), sync([reminder(3)])]);
  assert.deepEqual(phone.ids(), [3]);
});

test('a failed sync is reported and does not block the next one', async () => {
  const phone = fakePhone();
  let fail = true;
  const sync = createReminderSync({
    ...phone.deps,
    schedule: async (r) => {
      if (fail) throw new Error('no permission');
      await phone.deps.schedule(r);
    },
  });
  await assert.rejects(sync([reminder(1)]), /no permission/);
  fail = false;
  await sync([reminder(2)]);
  assert.deepEqual(phone.ids(), [2]);
});
