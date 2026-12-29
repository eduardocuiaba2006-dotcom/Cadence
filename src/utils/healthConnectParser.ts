import type { WorkoutExercise } from '../types';
import { toISODate } from './plannerMath';

export interface ParsedHealthWorkout {
  title: string;
  date: string;
  durationMin: number;
  caloriesBurned: number;
  notes: string;
  exercises: WorkoutExercise[];
}

export interface ParsedHealthDailyMetric {
  date: string;
  steps: number;
  activeCalories: number;
  sleepHours: number;
  restingHr: number;
}

export interface HealthConnectParseResult {
  format: 'health_connect_json' | 'csv' | 'tcx';
  workouts: ParsedHealthWorkout[];
  dailyMetrics: ParsedHealthDailyMetric[];
  warnings: string[];
}

function normalizeDate(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return toISODate(parsed);
  }
  return fallback;
}

function safeNumber(val: unknown, min = 0, max = 200000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function mapExerciseTypeName(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .trim()
      .replace(/^EXERCISE_TYPE_/, '')
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return 'Health Connect Workout';
}

function parseHealthConnectJson(text: string, todayIso: string): HealthConnectParseResult {
  const warnings: string[] = [];
  let data: Record<string, unknown>;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Root JSON value must be an object.');
    }
    data = parsed as Record<string, unknown>;
  } catch (err) {
    throw new Error(
      `Invalid JSON format: ${err instanceof Error ? err.message : 'Unable to parse file'}`,
    );
  }

  const workouts: ParsedHealthWorkout[] = [];
  const dailyMap = new Map<string, ParsedHealthDailyMetric>();

  const getMetric = (date: string): ParsedHealthDailyMetric => {
    const existing = dailyMap.get(date);
    if (existing) return existing;
    const created: ParsedHealthDailyMetric = {
      date,
      steps: 0,
      activeCalories: 0,
      sleepHours: 0,
      restingHr: 0,
    };
    dailyMap.set(date, created);
    return created;
  };

  // Exercise sessions (Android Health Connect ExerciseSessionRecord / workouts array)
  const rawSessions =
    (Array.isArray(data.exerciseSessions) && data.exerciseSessions) ||
    (Array.isArray(data.workouts) && data.workouts) ||
    (Array.isArray(data.ExerciseSessionRecord) && data.ExerciseSessionRecord) ||
    [];

  for (const item of rawSessions) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = normalizeDate(rec.date || rec.startTime || rec.start_time, todayIso);
    let durationMin = safeNumber(rec.durationMin ?? rec.durationMinutes ?? rec.duration_min, 0, 1440);

    if (durationMin === 0 && typeof rec.startTime === 'string' && typeof rec.endTime === 'string') {
      const startMs = Date.parse(rec.startTime);
      const endMs = Date.parse(rec.endTime);
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
        durationMin = Math.round((endMs - startMs) / 60000);
      }
    }

    const title = String(rec.title || mapExerciseTypeName(rec.exerciseType || rec.type)).slice(0, 160);
    const caloriesBurned = Math.round(
      safeNumber(rec.caloriesBurned ?? rec.activeCalories ?? rec.energyKcal ?? rec.calories, 0, 10000),
    );
    const notes = typeof rec.notes === 'string' ? rec.notes.slice(0, 1500) : 'Imported from Android Health Connect';

    const exercises: WorkoutExercise[] = [];
    if (Array.isArray(rec.exercises)) {
      for (const ex of rec.exercises.slice(0, 40)) {
        if (!ex || typeof ex !== 'object') continue;
        const e = ex as Record<string, unknown>;
        exercises.push({
          name: String(e.name || 'Exercise').slice(0, 80),
          muscleGroup: String(e.muscleGroup || 'Full Body').slice(0, 40),
          sets: Math.round(safeNumber(e.sets, 1, 50)),
          reps: Math.round(safeNumber(e.reps, 1, 500)),
          weight: Number(safeNumber(e.weight, 0, 1500).toFixed(1)),
        });
      }
    }

    workouts.push({
      title,
      date,
      durationMin,
      caloriesBurned,
      notes,
      exercises,
    });
  }

  // Steps records (StepsRecord / steps)
  const rawSteps =
    (Array.isArray(data.stepsRecords) && data.stepsRecords) ||
    (Array.isArray(data.StepsRecord) && data.StepsRecord) ||
    (Array.isArray(data.steps) && data.steps) ||
    [];

  for (const item of rawSteps) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = normalizeDate(rec.date || rec.startTime, todayIso);
    const count = Math.round(safeNumber(rec.count ?? rec.steps, 0, 200000));
    const metric = getMetric(date);
    metric.steps = Math.min(200000, metric.steps + count);
  }

  // Active Calories records
  const rawCalories =
    (Array.isArray(data.activeCaloriesRecords) && data.activeCaloriesRecords) ||
    (Array.isArray(data.ActiveCaloriesBurnedRecord) && data.ActiveCaloriesBurnedRecord) ||
    [];

  for (const item of rawCalories) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = normalizeDate(rec.date || rec.startTime, todayIso);
    const kcal = Math.round(safeNumber(rec.energyKcal ?? rec.calories ?? rec.kcal, 0, 20000));
    const metric = getMetric(date);
    metric.activeCalories = Math.min(20000, metric.activeCalories + kcal);
  }

  // Sleep records
  const rawSleep =
    (Array.isArray(data.sleepSessions) && data.sleepSessions) ||
    (Array.isArray(data.SleepSessionRecord) && data.SleepSessionRecord) ||
    [];

  for (const item of rawSleep) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = normalizeDate(rec.date || rec.endTime || rec.startTime, todayIso);
    let hours = safeNumber(rec.hours ?? rec.sleepHours, 0, 24);
    if (hours === 0 && typeof rec.startTime === 'string' && typeof rec.endTime === 'string') {
      const diffMs = Date.parse(rec.endTime) - Date.parse(rec.startTime);
      if (Number.isFinite(diffMs) && diffMs > 0) {
        hours = Number((diffMs / 3_600_000).toFixed(1));
      }
    }
    const metric = getMetric(date);
    metric.sleepHours = Math.min(24, Number((metric.sleepHours + hours).toFixed(1)));
  }

  // Resting Heart Rate records
  const rawHr =
    (Array.isArray(data.heartRateRecords) && data.heartRateRecords) ||
    (Array.isArray(data.RestingHeartRateRecord) && data.RestingHeartRateRecord) ||
    [];

  for (const item of rawHr) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = normalizeDate(rec.date || rec.time || rec.startTime, todayIso);
    const bpm = Math.round(safeNumber(rec.beatsPerMinute ?? rec.bpm ?? rec.restingHr, 0, 250));
    if (bpm > 0) {
      getMetric(date).restingHr = bpm;
    }
  }

  // Daily summary array shortcut (e.g. dailyMetrics: [{ date, steps, activeCalories, sleepHours, restingHr }])
  if (Array.isArray(data.dailyMetrics)) {
    for (const item of data.dailyMetrics) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const date = normalizeDate(rec.date, todayIso);
      const metric = getMetric(date);
      if (rec.steps !== undefined) metric.steps = Math.round(safeNumber(rec.steps, 0, 200000));
      if (rec.activeCalories !== undefined)
        metric.activeCalories = Math.round(safeNumber(rec.activeCalories, 0, 20000));
      if (rec.sleepHours !== undefined)
        metric.sleepHours = Number(safeNumber(rec.sleepHours, 0, 24).toFixed(1));
      if (rec.restingHr !== undefined) metric.restingHr = Math.round(safeNumber(rec.restingHr, 0, 250));
    }
  }

  if (workouts.length === 0 && dailyMap.size === 0) {
    warnings.push(
      'No Health Connect workout sessions or daily activity records were recognized in this JSON file.',
    );
  }

  return {
    format: 'health_connect_json',
    workouts,
    dailyMetrics: Array.from(dailyMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
    warnings,
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseHealthCsv(text: string, todayIso: string): HealthConnectParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV file must contain a header row and at least one data row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const workouts: ParsedHealthWorkout[] = [];
  const dailyMetrics: ParsedHealthDailyMetric[] = [];
  const warnings: string[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const getCol = (names: string[]): string => {
      for (const n of names) {
        const idx = headers.indexOf(n);
        if (idx !== -1 && cols[idx] !== undefined) return cols[idx];
      }
      return '';
    };

    const date = normalizeDate(getCol(['date', 'starttime', 'day', 'timestamp']), todayIso);
    const title = getCol(['title', 'workout', 'exercise', 'activity', 'type']);
    const durationMin = Math.round(
      safeNumber(getCol(['durationmin', 'duration', 'minutes']), 0, 1440),
    );
    const calories = Math.round(
      safeNumber(getCol(['calories', 'caloriesburned', 'activecalories', 'kcal']), 0, 10000),
    );
    const steps = Math.round(safeNumber(getCol(['steps', 'stepcount']), 0, 200000));
    const sleepHours = Number(safeNumber(getCol(['sleephours', 'sleep']), 0, 24).toFixed(1));
    const restingHr = Math.round(safeNumber(getCol(['restinghr', 'heartrate', 'bpm']), 0, 250));

    if (title || durationMin > 0) {
      workouts.push({
        title: (title || 'Imported Workout').slice(0, 160),
        date,
        durationMin,
        caloriesBurned: calories,
        notes: 'Imported from CSV activity export',
        exercises: [],
      });
    }

    if (steps > 0 || sleepHours > 0 || restingHr > 0 || (!title && calories > 0)) {
      dailyMetrics.push({
        date,
        steps,
        activeCalories: calories,
        sleepHours,
        restingHr,
      });
    }
  }

  if (workouts.length === 0 && dailyMetrics.length === 0) {
    warnings.push('No recognizable workout or step columns found in CSV.');
  }

  return { format: 'csv', workouts, dailyMetrics, warnings };
}

function parseTcxXml(text: string, todayIso: string): HealthConnectParseResult {
  const workouts: ParsedHealthWorkout[] = [];
  const warnings: string[] = [];
  const activityBlocks = text.match(/<Activity[\s\S]*?<\/Activity>/gi) || [];

  for (const block of activityBlocks) {
    const sportMatch = block.match(/Sport="([^"]+)"/i);
    const idMatch = block.match(/<Id>([^<]+)<\/Id>/i);
    const timeMatches = [...block.matchAll(/<TotalTimeSeconds>([\d.]+)<\/TotalTimeSeconds>/gi)];
    const calMatches = [...block.matchAll(/<Calories>([\d.]+)<\/Calories>/gi)];

    const totalSec = timeMatches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
    const totalCal = calMatches.reduce((sum, m) => sum + Number(m[1] || 0), 0);

    workouts.push({
      title: `${sportMatch?.[1] || 'Training'} Session`,
      date: normalizeDate(idMatch?.[1], todayIso),
      durationMin: Math.max(1, Math.round(totalSec / 60)),
      caloriesBurned: Math.round(totalCal),
      notes: 'Imported from TCX workout file',
      exercises: [],
    });
  }

  if (workouts.length === 0) {
    warnings.push('No <Activity> entries found in TCX file.');
  }

  return { format: 'tcx', workouts, dailyMetrics: [], warnings };
}

export function parseHealthConnectExport(
  fileName: string,
  rawContent: string,
  todayIso: string = toISODate(),
): HealthConnectParseResult {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    throw new Error('The selected file is empty.');
  }
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json') || trimmed.startsWith('{')) {
    return parseHealthConnectJson(trimmed, todayIso);
  }
  if (lower.endsWith('.tcx') || lower.endsWith('.xml') || trimmed.startsWith('<')) {
    return parseTcxXml(trimmed, todayIso);
  }
  return parseHealthCsv(trimmed, todayIso);
}

export function buildSampleHealthConnectExport(todayIso: string = toISODate()): string {
  return JSON.stringify(
    {
      source: 'Android Health Connect Export',
      exportedAt: `${todayIso}T12:00:00Z`,
      exerciseSessions: [
        {
          title: 'Upper Body Strength',
          exerciseType: 'EXERCISE_TYPE_WEIGHTLIFTING',
          startTime: `${todayIso}T07:30:00Z`,
          endTime: `${todayIso}T08:25:00Z`,
          activeCalories: 385,
          notes: 'Synced from Health Connect',
          exercises: [
            { name: 'Barbell Bench Press', muscleGroup: 'Chest', sets: 4, reps: 8, weight: 75 },
            { name: 'Seated Cable Row', muscleGroup: 'Back', sets: 4, reps: 10, weight: 60 },
            { name: 'Overhead Dumbbell Press', muscleGroup: 'Shoulders', sets: 3, reps: 10, weight: 22 },
          ],
        },
      ],
      stepsRecords: [{ date: todayIso, count: 8420 }],
      activeCaloriesRecords: [{ date: todayIso, energyKcal: 620 }],
      sleepSessions: [{ date: todayIso, hours: 7.6 }],
      heartRateRecords: [{ date: todayIso, beatsPerMinute: 58 }],
    },
    null,
    2,
  );
}
