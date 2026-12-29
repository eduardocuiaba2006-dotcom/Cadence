import type { Translations } from '../i18n/translations';
import type {
  AppLanguage,
  CalendarEvent,
  CollegeAssignment,
  HabitItem,
  NavSection,
  TaskItem,
} from '../types';
import { addDays, calculateWeeklyAdherence, formatHHMMForLocale, toISODate } from './plannerMath';
import { writeJson, type WritableStorage } from './safeStorage';

const SETTINGS_KEY = 'cadence_reminders_v1';
const HORIZON_DAYS = 30;
/** Android refuses more than 500 alarms per app. */
const MAX_REMINDERS = 200;
const MAX_TITLES_IN_BODY = 5;

export const EVENT_LEAD_OPTIONS = [0, 10, 30, 60] as const;

export interface ReminderSettings {
  enabled: boolean;
  eventLeadMin: number;
  dailyTime: string;
  habits: boolean;
  habitTime: string;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  eventLeadMin: 10,
  dailyTime: '09:00',
  habits: true,
  habitTime: '20:00',
};

export interface PlannedReminder {
  id: number;
  title: string;
  body: string;
  atMs: number;
  /** Section opened when the user taps the notification. */
  section: NavSection;
}

export interface ReminderInput {
  now: Date;
  settings: ReminderSettings;
  events: CalendarEvent[];
  tasks: TaskItem[];
  habits: HabitItem[];
  assignments: CollegeAssignment[];
  language: AppLanguage;
  texts: Translations['reminders'];
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

function localTime(dateIso: string, hhmm: string): number {
  const [year, month, day] = dateIso.split('-').map(Number);
  const [hours, minutes] = hhmm.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes).getTime();
}

/** Android notification ids are 32-bit ints; hashing the key keeps them stable between runs. */
function notificationId(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193);
  }
  return (hash & 0x7fffffff) || 1;
}

export function planReminders(input: ReminderInput): PlannedReminder[] {
  const { now, settings, events, tasks, habits, assignments, language, texts } = input;
  if (!settings.enabled) return [];

  const nowMs = now.getTime();
  const todayIso = toISODate(now);
  const lastDayIso = addDays(todayIso, HORIZON_DAYS);
  const planned: PlannedReminder[] = [];
  const add = (key: string, reminder: Omit<PlannedReminder, 'id'>) => {
    if (reminder.atMs > nowMs) planned.push({ id: notificationId(key), ...reminder });
  };
  const join = (titles: string[]) => {
    const shown = titles.slice(0, MAX_TITLES_IN_BODY);
    const hidden = titles.length - shown.length;
    return [...shown, ...(hidden > 0 ? [texts.andMore(hidden)] : [])].join(' · ');
  };

  for (const event of events) {
    if (event.allDay || !isValidTime(event.startTime) || event.date > lastDayIso) continue;
    const startMs = localTime(event.date, event.startTime);
    const warnMs = startMs - settings.eventLeadMin * 60_000;
    add(`event:${event.id}`, {
      title: event.title,
      body: texts.eventBody(formatHHMMForLocale(event.startTime, language), event.location),
      atMs: warnMs > nowMs ? warnMs : startMs,
      section: 'calendar',
    });
  }

  for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
    const dayIso = addDays(todayIso, offset);
    const nextDayIso = addDays(dayIso, 1);
    const openAssignments = assignments.filter((a) => a.status !== 'submitted');

    const dueTasks = tasks.filter((t) => !t.completed && t.dueDate === dayIso);
    const dueWork = openAssignments.filter((a) => a.dueDate === dayIso);
    const allDayEvents = events.filter(
      (e) => e.date === dayIso && (e.allDay || !isValidTime(e.startTime)),
    );
    const dueTomorrow = openAssignments.filter((a) => a.dueDate === nextDayIso);
    const todayTitles = [...allDayEvents, ...dueWork, ...dueTasks].map((item) => item.title);
    const tomorrowTitles = dueTomorrow.map((a) => `${texts.tomorrowPrefix}${a.title}`);

    if (todayTitles.length + tomorrowTitles.length > 0) {
      add(`day:${dayIso}`, {
        title:
          todayTitles.length > 0 ? texts.dailyTitle(todayTitles.length) : tomorrowTitles[0],
        body: join([...todayTitles, ...tomorrowTitles]),
        atMs: localTime(dayIso, settings.dailyTime),
        section: dueTasks.length > 0 ? 'tasks' : allDayEvents.length > 0 ? 'calendar' : 'college',
      });
    }

    if (settings.habits) {
      // Today: only what is still open and below its weekly goal. Later days are not known yet.
      const pending = habits.filter((habit) => {
        if (offset > 0) return true;
        const week = calculateWeeklyAdherence(habit, todayIso);
        return !habit.completedDates.includes(todayIso) && week.completedInWindow < week.target;
      });
      if (pending.length > 0) {
        add(`habits:${dayIso}`, {
          title: texts.habitsTitle,
          body: join(pending.map((habit) => habit.name)),
          atMs: localTime(dayIso, settings.habitTime),
          section: 'habits',
        });
      }
    }
  }

  return planned.sort((a, b) => a.atMs - b.atMs).slice(0, MAX_REMINDERS);
}

export function loadReminderSettings(storage: Pick<Storage, 'getItem'>): ReminderSettings {
  const fallback = DEFAULT_REMINDER_SETTINGS;
  try {
    const raw = JSON.parse(storage.getItem(SETTINGS_KEY) ?? '{}') as Partial<ReminderSettings>;
    return {
      enabled: raw.enabled === true,
      eventLeadMin: (EVENT_LEAD_OPTIONS as readonly unknown[]).includes(raw.eventLeadMin)
        ? (raw.eventLeadMin as number)
        : fallback.eventLeadMin,
      dailyTime: isValidTime(raw.dailyTime) ? raw.dailyTime : fallback.dailyTime,
      habits: raw.habits ?? fallback.habits,
      habitTime: isValidTime(raw.habitTime) ? raw.habitTime : fallback.habitTime,
    };
  } catch {
    return { ...fallback };
  }
}

export function saveReminderSettings(storage: WritableStorage, settings: ReminderSettings): void {
  writeJson(storage, SETTINGS_KEY, settings);
}
