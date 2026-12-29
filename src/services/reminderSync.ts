import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NavSection } from '../types';
import type { PlannedReminder } from '../utils/reminders';

const CHANNEL_ID = 'reminders';

export interface ReminderSyncDeps {
  pendingIds: () => Promise<number[]>;
  cancel: (ids: number[]) => Promise<void>;
  schedule: (reminders: PlannedReminder[]) => Promise<void>;
}

/** Returns a function that makes the phone's scheduled reminders match the plan it is given. */
export function createReminderSync(deps: ReminderSyncDeps) {
  let queue: Promise<void> = Promise.resolve();
  let latest = 0;

  return (planned: PlannedReminder[]): Promise<void> => {
    latest += 1;
    const turn = latest;
    const run = queue.then(async () => {
      if (turn !== latest) return; // a newer plan is waiting
      const wanted = new Set(planned.map((reminder) => reminder.id));
      const stale = (await deps.pendingIds()).filter((id) => !wanted.has(id));
      if (stale.length > 0) await deps.cancel(stale);
      if (planned.length > 0) await deps.schedule(planned);
    });
    queue = run.catch(() => undefined);
    return run;
  };
}

const syncWithPhone = createReminderSync({
  pendingIds: async () =>
    (await LocalNotifications.getPending()).notifications.map((item) => item.id),
  cancel: (ids) => LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) }),
  schedule: async (reminders) => {
    await LocalNotifications.schedule({
      notifications: reminders.map((reminder) => ({
        id: reminder.id,
        title: reminder.title,
        body: reminder.body,
        largeBody: reminder.body,
        channelId: CHANNEL_ID,
        schedule: { at: new Date(reminder.atMs), allowWhileIdle: true },
        extra: { section: reminder.section },
      })),
    });
  },
});

export const remindersSupported = (): boolean => Capacitor.isNativePlatform();

export async function syncReminders(
  planned: PlannedReminder[],
  channelName: string,
): Promise<void> {
  if (planned.length > 0) {
    await LocalNotifications.createChannel({ id: CHANNEL_ID, name: channelName, importance: 4 });
  }
  await syncWithPhone(planned);
}

export async function hasReminderPermission(): Promise<boolean> {
  return (await LocalNotifications.checkPermissions()).display === 'granted';
}

export async function requestReminderPermission(): Promise<boolean> {
  return (await LocalNotifications.requestPermissions()).display === 'granted';
}

/** Calls back with the section to open when the user taps a reminder. Returns a cleanup. */
export function onReminderTapped(open: (section: NavSection) => void): () => void {
  const listener = LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const section = (action.notification.extra as { section?: NavSection } | undefined)?.section;
    if (section) open(section);
  });
  return () => {
    void listener.then((handle) => handle.remove());
  };
}
