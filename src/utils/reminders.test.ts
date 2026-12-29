import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../i18n/translations';
import type { CalendarEvent, CollegeAssignment, HabitItem, TaskItem } from '../types';
import {
  DEFAULT_REMINDER_SETTINGS,
  loadReminderSettings,
  planReminders,
  saveReminderSettings,
  type ReminderInput,
} from './reminders';

const NOW = new Date(2026, 11, 29, 8, 0);
const base = { ownerId: 'u', createdAtMs: 0 };

const event = (o: Partial<CalendarEvent>): CalendarEvent => ({
  ...base, id: 'ev', title: 'Dentista', date: '2026-12-29', startTime: '14:00', endTime: '15:00',
  allDay: false, category: 'Personal', location: '', notes: '', ...o,
});
const task = (o: Partial<TaskItem>): TaskItem => ({
  ...base, id: 't', title: 'Pagar conta', notes: '', dueDate: '2026-12-29', priority: 'medium',
  category: 'Personal', completed: false, ...o,
});
const habit = (o: Partial<HabitItem>): HabitItem => ({
  ...base, id: 'h', name: 'Ler', category: 'Study', targetDaysPerWeek: 5, completedDates: [], ...o,
});
const assignment = (o: Partial<CollegeAssignment>): CollegeAssignment => ({
  ...base, id: 'a', courseId: 'c', title: 'Prova de Cálculo', kind: 'Exam', status: 'not_started',
  dueDate: '2026-12-31', submissionNote: '', weightPct: 30, ...o,
});

function plan(o: Partial<ReminderInput>) {
  return planReminders({
    now: NOW,
    settings: { ...DEFAULT_REMINDER_SETTINGS, enabled: true, habits: false },
    events: [], tasks: [], habits: [], assignments: [],
    language: 'pt-BR',
    texts: TRANSLATIONS['pt-BR'].reminders,
    ...o,
  });
}
const at = (ms: number) => {
  const d = new Date(ms);
  return `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

test('nothing is scheduled while reminders are off', () => {
  assert.deepEqual(plan({ settings: { ...DEFAULT_REMINDER_SETTINGS, enabled: false }, events: [event({})] }), []);
});

test('a timed event warns the chosen minutes before it starts', () => {
  const [r] = plan({ events: [event({ location: 'Centro' })] });
  assert.equal(at(r.atMs), '29/12 13:50');
  assert.equal(r.title, 'Dentista');
  assert.match(r.body, /14:00.*Centro/);
  assert.equal(r.section, 'calendar');
});

test('an event too close for the advance warning is announced when it starts', () => {
  const [r] = plan({ events: [event({ startTime: '08:05' })] });
  assert.equal(at(r.atMs), '29/12 08:05');
});

test('events that already started and events beyond 30 days are left out', () => {
  assert.deepEqual(plan({ events: [event({ startTime: '07:00' }), event({ id: 'far', date: '2027-03-01' })] }), []);
});

test('the daily summary gathers open tasks, deadlines and all-day events in one notification', () => {
  const result = plan({
    tasks: [task({}), task({ id: 't2', title: 'Feita', completed: true })],
    events: [event({ allDay: true, startTime: '', title: 'Feriado' })],
    assignments: [assignment({ dueDate: '2026-12-29', title: 'Lista 1' }), assignment({ id: 'a2', dueDate: '2026-12-29', title: 'Enviado', status: 'submitted' })],
  });
  assert.equal(result.length, 1);
  assert.equal(at(result[0].atMs), '29/12 09:00');
  assert.equal(result[0].title, 'Hoje: 3 itens');
  for (const title of ['Pagar conta', 'Feriado', 'Lista 1']) assert.ok(result[0].body.includes(title), title);
  assert.ok(!/Feita|Enviado/.test(result[0].body));
});

test('a college deadline is announced the day before and on the day', () => {
  const result = plan({ assignments: [assignment({})] });
  assert.deepEqual(result.map((r) => at(r.atMs)), ['30/12 09:00', '31/12 09:00']);
  assert.match(result[0].body, /Amanhã: Prova de Cálculo/);
  assert.doesNotMatch(result[1].body, /Amanhã/);
});

test('today has no summary once its time has passed', () => {
  assert.deepEqual(plan({ now: new Date(2026, 11, 29, 10, 0), tasks: [task({})] }), []);
});

test('habit reminder skips today when the habit is done, and returns tomorrow', () => {
  const settings = { ...DEFAULT_REMINDER_SETTINGS, enabled: true, habits: true };
  const pending = plan({ settings, habits: [habit({})] });
  assert.equal(at(pending[0].atMs), '29/12 20:00');
  const done = plan({ settings, habits: [habit({ completedDates: ['2026-12-29'] })] });
  assert.equal(at(done[0].atMs), '30/12 20:00');
});

test('reminders have unique positive 32-bit ids that do not change between runs', () => {
  const input = {
    settings: { ...DEFAULT_REMINDER_SETTINGS, enabled: true, habits: true },
    habits: [habit({})], tasks: [task({})], events: [event({}), event({ id: 'ev2' })],
  };
  const ids = plan(input).map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => Number.isInteger(id) && id > 0 && id <= 0x7fffffff));
  assert.deepEqual(plan(input).map((r) => r.id), ids);
});

test('reminder settings are kept on the device and invalid values fall back to defaults', () => {
  const map = new Map<string, string>();
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  assert.deepEqual(loadReminderSettings(storage), DEFAULT_REMINDER_SETTINGS);
  const custom = { enabled: true, eventLeadMin: 30, dailyTime: '07:15', habits: false, habitTime: '21:00' };
  saveReminderSettings(storage, custom);
  assert.deepEqual(loadReminderSettings(storage), custom);
  map.set([...map.keys()][0], '{"enabled":true,"eventLeadMin":-5,"dailyTime":"99:99"}');
  assert.deepEqual(loadReminderSettings(storage), { ...DEFAULT_REMINDER_SETTINGS, enabled: true });
});
