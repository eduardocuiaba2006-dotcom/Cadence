import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyGoalsSummary,
  calculateCurrentStreak,
  calculateDailyMacros,
  calculateExerciseVolume,
  calculateLongestStreak,
  calculateMacroProgress,
  calculateWeeklyAdherence,
  computeAccentPalette,
  estimateOneRepMax,
  extractPersonalRecords,
  formatCalendarTimeRange,
  formatRelativeDue,
  formatTimerClock,
  getMonthGrid,
  sortCalendarEvents,
} from './plannerMath';
import { DEFAULT_PREFERENCES } from '../types';
import {
  formatTimeForLocale,
  getLocaleTag,
  normalizeAppLanguage,
  TRANSLATIONS,
} from '../i18n/translations';

test('habit streak calculation counts consecutive days ending today or yesterday', () => {
  assert.equal(calculateCurrentStreak(['2026-12-24', '2026-12-25', '2026-12-26'], '2026-12-26'), 3);
  assert.equal(calculateCurrentStreak(['2026-12-24', '2026-12-25'], '2026-12-26'), 2);
  assert.equal(calculateCurrentStreak(['2026-12-20', '2026-12-21'], '2026-12-26'), 0);
  assert.equal(calculateLongestStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10']), 3);
});

test('weekly habit adherence calculates percentage against weekly target', () => {
  const res = calculateWeeklyAdherence(
    {
      completedDates: ['2026-12-22', '2026-12-24', '2026-12-26', '2026-11-01'],
      targetDaysPerWeek: 5,
    },
    '2026-12-26',
  );
  assert.equal(res.completedInWindow, 3);
  assert.equal(res.pct, 60);
});

test('workout volume, Epley 1RM, and PR extraction work accurately', () => {
  assert.equal(calculateExerciseVolume({ sets: 3, reps: 8, weight: 80 }), 1920);
  assert.equal(estimateOneRepMax(80, 8), 101);
  assert.equal(estimateOneRepMax(100, 1), 100);

  const prs = extractPersonalRecords([
    {
      id: 'w1',
      ownerId: 'u1',
      title: 'Push',
      date: '2026-12-20',
      durationMin: 50,
      caloriesBurned: 320,
      source: 'manual',
      notes: '',
      createdAtMs: 1,
      exercises: [{ name: 'Bench Press', muscleGroup: 'Chest', sets: 3, reps: 8, weight: 80 }],
    },
    {
      id: 'w2',
      ownerId: 'u1',
      title: 'Push 2',
      date: '2026-12-26',
      durationMin: 55,
      caloriesBurned: 350,
      source: 'manual',
      notes: '',
      createdAtMs: 2,
      exercises: [{ name: 'bench press', muscleGroup: 'Chest', sets: 3, reps: 5, weight: 95 }],
    },
  ]);

  assert.equal(prs.length, 1);
  assert.equal(prs[0].bestWeight, 95);
  assert.equal(prs[0].estimated1RM, 111);
});

test('macro aggregation and remaining targets compute accurately', () => {
  const totals = calculateDailyMacros(
    [
      {
        id: 'm1',
        ownerId: 'u1',
        name: 'Oats',
        date: '2026-12-26',
        mealType: 'Breakfast',
        calories: 420,
        protein: 24,
        carbs: 62,
        fat: 9,
        createdAtMs: 1,
      },
      {
        id: 'm2',
        ownerId: 'u1',
        name: 'Chicken Bowl',
        date: '2026-12-26',
        mealType: 'Lunch',
        calories: 640,
        protein: 52,
        carbs: 65,
        fat: 16,
        createdAtMs: 2,
      },
      {
        id: 'm3',
        ownerId: 'u1',
        name: 'Yesterday Dinner',
        date: '2026-12-25',
        mealType: 'Dinner',
        calories: 700,
        protein: 40,
        carbs: 70,
        fat: 20,
        createdAtMs: 3,
      },
    ],
    '2026-12-26',
  );

  assert.deepEqual(totals, { calories: 1060, protein: 76, carbs: 127, fat: 25 });
  assert.deepEqual(calculateMacroProgress(1060, 2400), {
    pct: 44,
    remaining: 1340,
    isOver: false,
  });
});

test('accent color contrast chooses dark ink for bright colors and white ink for deep colors', () => {
  const cobalt = computeAccentPalette('#2563EB');
  assert.equal(cobalt.contrastText, '#FFFFFF');
  assert.equal(cobalt.hexLinkLight, '#1E4FBC');
  assert.equal(cobalt.hexLinkDark, '#5F83D0');
  assert.notEqual(cobalt.hexLinkLight, cobalt.hex500);
  assert.notEqual(cobalt.hexLinkDark, cobalt.hexTextDark);

  const channelSum = (hex: string) =>
    parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
  for (const hex of ['#2563EB', '#059669', '#D97706', '#DC2626']) {
    const p = computeAccentPalette(hex);
    assert.ok(channelSum(p.hexLinkLight) < channelSum(p.hex500));
    assert.ok(channelSum(p.hexLinkDark) < channelSum(p.hexTextDark));
  }

  assert.equal(computeAccentPalette('#FACC15').contrastText, '#0F172A');
  assert.equal(computeAccentPalette('invalid').hex500, '#2563EB');
});

test('calendar month grid always produces 42 cells and relative due dates classify correctly in pt-BR and en', () => {
  const grid = getMonthGrid(2026, 11); // December 2026
  assert.equal(grid.length, 42);
  assert.equal(formatRelativeDue('2026-12-24', '2026-12-26').tone, 'overdue');
  assert.equal(formatRelativeDue('2026-12-26', '2026-12-26').tone, 'today');
  assert.equal(formatRelativeDue('2026-12-27', '2026-12-26', 'pt-BR').label, 'Vence amanhã');
  assert.equal(formatRelativeDue('2026-12-27', '2026-12-26', 'en').label, 'Due tomorrow');
  assert.equal(formatRelativeDue('2026-12-26', '2026-12-26', 'pt-BR').label, 'Vence hoje');
  assert.equal(formatRelativeDue('2026-12-24', '2026-12-26', 'pt-BR').label, '2 dias em atraso');
  assert.equal(formatTimerClock(125), '02:05');
});

test('i18n defaults to pt-BR, normalizes languages, formats locale time, and keeps pt-BR/en dictionaries in sync', () => {
  assert.equal(DEFAULT_PREFERENCES.language, 'pt-BR');
  assert.equal(normalizeAppLanguage(undefined), 'pt-BR');
  assert.equal(normalizeAppLanguage('pt-BR'), 'pt-BR');
  assert.equal(normalizeAppLanguage('en'), 'en');
  assert.equal(normalizeAppLanguage('fr'), 'pt-BR');

  assert.equal(getLocaleTag('pt-BR'), 'pt-BR');
  assert.equal(getLocaleTag('en'), 'en-US');

  const sampleDate = new Date(2026, 11, 26, 14, 30, 0);
  assert.equal(formatTimeForLocale(sampleDate, 'pt-BR'), '14:30');
  assert.match(formatTimeForLocale(sampleDate, 'en'), /2:30/);

  const ptKeys = Object.keys(TRANSLATIONS['pt-BR']).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(ptKeys, enKeys);

  for (const section of ptKeys as Array<keyof typeof TRANSLATIONS.en>) {
    const ptSectionKeys = Object.keys(TRANSLATIONS['pt-BR'][section]).sort();
    const enSectionKeys = Object.keys(TRANSLATIONS.en[section]).sort();
    assert.deepEqual(ptSectionKeys, enSectionKeys, `Mismatch in translation section "${section}"`);
  }
});

test('daily goals summary aggregates across modules', () => {
  const summary = buildDailyGoalsSummary({
    todayIso: '2026-12-26',
    tasks: [
      {
        id: 't1',
        ownerId: 'u1',
        title: 'Submit lab',
        notes: '',
        dueDate: '2026-12-26',
        priority: 'high',
        category: 'College',
        completed: true,
        createdAtMs: 1,
      },
    ],
    habits: [
      {
        id: 'h1',
        ownerId: 'u1',
        name: 'Read',
        category: 'Study',
        targetDaysPerWeek: 7,
        completedDates: ['2026-12-26'],
        createdAtMs: 1,
      },
    ],
    meals: [],
    workouts: [],
    todaySnapshot: {
      id: '2026-12-26',
      ownerId: 'u1',
      date: '2026-12-26',
      steps: 9100,
      activeCalories: 500,
      sleepHours: 7.5,
      restingHr: 57,
      waterMl: 1500,
      source: 'health_connect',
    },
    assignments: [],
    preferences: DEFAULT_PREFERENCES,
  });

  assert.equal(summary.tasksCompletedToday, 1);
  assert.equal(summary.habitsDoneToday, 1);
  assert.equal(summary.stepsToday, 9100);
});

test('standalone calendar sorting places all-day first, then chronological startTime, and formats pt-BR / en ranges', () => {
  const sorted = sortCalendarEvents([
    { id: 'e1', date: '2026-12-26', allDay: false, startTime: '14:30', createdAtMs: 1 },
    { id: 'e2', date: '2026-12-26', allDay: true, startTime: '', createdAtMs: 2 },
    { id: 'e3', date: '2026-12-26', allDay: false, startTime: '08:15', createdAtMs: 3 },
    { id: 'e4', date: '2026-12-25', allDay: false, startTime: '19:00', createdAtMs: 4 },
  ]);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['e4', 'e2', 'e3', 'e1'],
  );

  assert.equal(
    formatCalendarTimeRange(
      { allDay: true, startTime: '', endTime: '' },
      'pt-BR',
      'Dia inteiro',
    ),
    'Dia inteiro',
  );
  assert.equal(
    formatCalendarTimeRange(
      { allDay: false, startTime: '09:00', endTime: '10:30' },
      'pt-BR',
      'Dia inteiro',
    ),
    '09:00 – 10:30',
  );
  assert.equal(
    formatCalendarTimeRange(
      { allDay: false, startTime: '14:30', endTime: '16:00' },
      'en',
      'All day',
    ),
    '2:30 PM – 4:00 PM',
  );
});

