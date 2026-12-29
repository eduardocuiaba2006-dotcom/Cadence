import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, type PlannerDataBundle, type TaskItem } from '../types';
import { BackupFormatError, countItems, createBackup, mergeBackup, parseBackup } from './backup';

const owner = { ownerId: 'local_sandbox_user' };

function task(id: string, title: string, createdAtMs: number): TaskItem {
  return {
    ...owner, id, title, createdAtMs,
    notes: 'ação', dueDate: '', priority: 'high', category: 'College', completed: false,
  };
}

function bundle(overrides: Partial<PlannerDataBundle> = {}): PlannerDataBundle {
  return {
    preferences: { ...DEFAULT_PREFERENCES },
    calendarEvents: [], tasks: [], habits: [], workouts: [], healthSnapshots: [],
    meals: [], ideas: [], courses: [], assignments: [], notes: [],
    ...overrides,
  };
}

const FULL = bundle({
  preferences: { ...DEFAULT_PREFERENCES, themeMode: 'dark', accentHex: '#059669', waterGoalMl: 2500 },
  calendarEvents: [{ ...owner, id: 'ev_1', title: 'Reunião', date: '2026-12-30', startTime: '14:00', endTime: '15:00', allDay: false, category: 'Work', location: 'Sala 2', notes: '', createdAtMs: 1 }],
  tasks: [task('task_1', 'Lição', 2)],
  habits: [{ ...owner, id: 'habit_1', name: 'Ler', category: 'Study', targetDaysPerWeek: 5, completedDates: ['2026-12-28'], createdAtMs: 3 }],
  workouts: [{ ...owner, id: 'workout_1', title: 'Pernas', date: '2026-12-28', durationMin: 50, caloriesBurned: 300, source: 'manual', notes: '', exercises: [{ name: 'Agachamento', muscleGroup: 'Pernas', sets: 4, reps: 8, weight: 80.5 }], createdAtMs: 4 }],
  healthSnapshots: [{ ...owner, id: '2026-12-28', date: '2026-12-28', steps: 8000, activeCalories: 400, sleepHours: 7.5, restingHr: 60, waterMl: 2000, source: 'manual' }],
  meals: [{ ...owner, id: 'meal_1', name: 'Pão', date: '2026-12-28', mealType: 'Breakfast', calories: 200, protein: 6, carbs: 40, fat: 2, createdAtMs: 5 }],
  ideas: [{ ...owner, id: 'idea_1', title: 'Logo', kind: 'Sketch', body: '', swatches: ['#2563EB'], sketchStrokes: [{ color: '#000000', width: 3, points: [{ x: 1, y: 2 }, { x: 5, y: 9 }] }], pinned: true, createdAtMs: 6 }],
  courses: [{ ...owner, id: 'course_1', code: 'MAT1', name: 'Cálculo', professor: '', schedule: '', credits: 4, semester: '2026-2', createdAtMs: 7 }],
  assignments: [{ ...owner, id: 'asgn_1', courseId: 'course_1', title: 'Lista 1', kind: 'Assignment', status: 'in_progress', dueDate: '2027-01-02', submissionNote: '', weightPct: 15, createdAtMs: 8 }],
  notes: [{ ...owner, id: 'note_1', courseId: 'general', title: 'Aula', lectureDate: '2026-12-20', topics: ['limites'], content: 'Integração', createdAtMs: 9 }],
});

test('a backup restores every kind of item exactly as it was', () => {
  const parsed = parseBackup(createBackup(FULL, '2026-12-29T12:00:00.000Z'));
  assert.deepEqual(parsed.data, FULL);
  assert.equal(parsed.skipped, 0);
  assert.equal(parsed.exportedAt, '2026-12-29T12:00:00.000Z');
  assert.equal(countItems(parsed.data), 10);
});

test('importing adds to what is on the device and deletes nothing', () => {
  const current = bundle({ tasks: [task('task_local', 'Só no celular', 50), task('task_1', 'Antiga', 2)] });
  const merged = mergeBackup(current, bundle({ tasks: [task('task_1', 'Do backup', 2)] }));
  assert.deepEqual(merged.tasks.map((t) => t.title), ['Só no celular', 'Do backup']);
});

test('files that are not Cadence backups are refused', () => {
  for (const text of ['', 'not json', '[]', '{}', '{"app":"other","version":1,"data":{}}']) {
    assert.throws(() => parseBackup(text), BackupFormatError, text);
  }
});

test('a backup from a newer app version is refused instead of half-read', () => {
  assert.throws(() => parseBackup('{"app":"cadence","version":99,"data":{}}'), BackupFormatError);
});

test('damaged items are skipped and counted, good ones are kept', () => {
  const raw = JSON.parse(createBackup(FULL, '2026-12-29T12:00:00.000Z'));
  raw.data.tasks.push(null, { id: 'x' }, { id: 'bad id!', title: 'a' }, { id: 'task_9', title: 'Ok', priority: 'urgent!!' });
  raw.data.habits = 'oops';
  raw.data.calendarEvents[0].date = 'amanhã';
  raw.data.preferences.accentHex = 'red';
  const parsed = parseBackup(JSON.stringify(raw));
  assert.deepEqual(parsed.data.tasks.map((t) => t.id), ['task_1', 'task_9']);
  assert.equal(parsed.data.tasks[1].priority, 'medium');
  assert.deepEqual(parsed.data.habits, []);
  assert.deepEqual(parsed.data.calendarEvents, []);
  assert.equal(parsed.data.preferences.accentHex, DEFAULT_PREFERENCES.accentHex);
  assert.equal(parsed.skipped, 4);
});
