import { DEFAULT_PREFERENCES, FIELD_LIMITS, type PlannerDataBundle } from '../types';
import { isValidHexColor } from './plannerMath';

const APP_MARKER = 'cadence';
const BACKUP_VERSION = 1;

export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFormatError';
  }
}

export interface ParsedBackup {
  data: PlannerDataBundle;
  exportedAt: string;
  /** Items left out because they were damaged. */
  skipped: number;
}

type Collections = Omit<PlannerDataBundle, 'preferences'>;
type Raw = Record<string, unknown>;

/** Reads one field. Returns undefined when the value is unusable and has no safe default. */
type Reader<T> = (value: unknown) => T | undefined;
type Readers<T> = { [K in keyof T]-?: Reader<T[K]> };

const isObject = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text =
  (max: number): Reader<string> =>
  (v) =>
    typeof v === 'string' ? v.slice(0, max) : '';
const requiredText =
  (max: number): Reader<string> =>
  (v) =>
    typeof v === 'string' && v.trim() ? v.slice(0, max) : undefined;
const number =
  (min: number, max: number, fallback = 0): Reader<number> =>
  (v) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const boolean: Reader<boolean> = (v) => v === true;
const oneOf =
  <T extends string>(options: readonly T[], fallback: T): Reader<T> =>
  (v) =>
    options.includes(v as T) ? (v as T) : fallback;
const id: Reader<string> = (v) =>
  typeof v === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v) ? v : undefined;
const date: Reader<string> = (v) =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
const optionalDate: Reader<string> = (v) => date(v) ?? '';
const time: Reader<string> = (v) =>
  typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
const list =
  <T>(reader: Reader<T>, max: number): Reader<T[]> =>
  (v) =>
    Array.isArray(v)
      ? v.map(reader).filter((item): item is T => item !== undefined).slice(0, max)
      : [];
const hexColor: Reader<string> = (v) =>
  typeof v === 'string' && isValidHexColor(v) ? v : undefined;
const createdAt = number(0, Number.MAX_SAFE_INTEGER);

function record<T>(readers: Readers<T>): Reader<T> {
  return (value) => {
    if (!isObject(value)) return undefined;
    const result: Raw = {};
    for (const key of Object.keys(readers) as (keyof T & string)[]) {
      const field = readers[key](value[key]);
      if (field === undefined) return undefined;
      result[key] = field;
    }
    return result as T;
  };
}

const base = { id, ownerId: text(128) };
const source = oneOf(['manual', 'health_connect'], 'manual');

const READERS: { [K in keyof Collections]: Reader<Collections[K][number]> } = {
  calendarEvents: record({
    ...base,
    title: requiredText(FIELD_LIMITS.eventTitle),
    date,
    startTime: time,
    endTime: time,
    allDay: boolean,
    category: oneOf(['Personal', 'College', 'Fitness', 'Work', 'Other'], 'Personal'),
    location: text(FIELD_LIMITS.eventLocation),
    notes: text(FIELD_LIMITS.eventNotes),
    createdAtMs: createdAt,
  }),
  tasks: record({
    ...base,
    title: requiredText(FIELD_LIMITS.taskTitle),
    notes: text(FIELD_LIMITS.taskNotes),
    dueDate: optionalDate,
    priority: oneOf(['low', 'medium', 'high'], 'medium'),
    category: oneOf(['Personal', 'Work', 'College', 'Fitness', 'Design'], 'Personal'),
    completed: boolean,
    createdAtMs: createdAt,
  }),
  habits: record({
    ...base,
    name: requiredText(FIELD_LIMITS.habitName),
    category: oneOf(['Health', 'Study', 'Focus', 'Routine'], 'Health'),
    targetDaysPerWeek: number(1, 7, 5),
    completedDates: list(date, 400),
    createdAtMs: createdAt,
  }),
  workouts: record({
    ...base,
    title: requiredText(FIELD_LIMITS.workoutTitle),
    date,
    durationMin: number(0, 1440),
    caloriesBurned: number(0, 10000),
    source,
    notes: text(FIELD_LIMITS.workoutNotes),
    exercises: list(
      record({
        name: requiredText(80),
        muscleGroup: text(40),
        sets: number(0, 1000),
        reps: number(0, 10000),
        weight: number(0, 10000),
      }),
      40,
    ),
    createdAtMs: createdAt,
  }),
  healthSnapshots: record({
    ...base,
    date,
    steps: number(0, 200000),
    activeCalories: number(0, 20000),
    sleepHours: number(0, 24),
    restingHr: number(0, 250),
    waterMl: number(0, 20000),
    source,
  }),
  meals: record({
    ...base,
    name: requiredText(FIELD_LIMITS.mealName),
    date,
    mealType: oneOf(['Breakfast', 'Lunch', 'Dinner', 'Snack'], 'Lunch'),
    calories: number(0, 10000),
    protein: number(0, 1000),
    carbs: number(0, 1000),
    fat: number(0, 1000),
    createdAtMs: createdAt,
  }),
  ideas: record({
    ...base,
    title: requiredText(FIELD_LIMITS.ideaTitle),
    kind: oneOf(['Idea', 'Design', 'Sketch', 'Palette', 'Reference'], 'Idea'),
    body: text(FIELD_LIMITS.ideaBody),
    swatches: list(hexColor, FIELD_LIMITS.ideaSwatches),
    sketchStrokes: list(
      record({
        color: hexColor,
        width: number(0.5, 100, 3),
        points: list(record({ x: number(-10000, 10000), y: number(-10000, 10000) }), 5000),
      }),
      FIELD_LIMITS.ideaStrokes,
    ),
    pinned: boolean,
    createdAtMs: createdAt,
  }),
  courses: record({
    ...base,
    code: requiredText(FIELD_LIMITS.courseCode),
    name: text(FIELD_LIMITS.courseName),
    professor: text(FIELD_LIMITS.courseProfessor),
    schedule: text(FIELD_LIMITS.courseSchedule),
    credits: number(0, 20),
    semester: text(FIELD_LIMITS.courseSemester),
    createdAtMs: createdAt,
  }),
  assignments: record({
    ...base,
    courseId: text(128),
    title: requiredText(FIELD_LIMITS.assignmentTitle),
    kind: oneOf(['Assignment', 'Project', 'Exam', 'Lab', 'Presentation'], 'Assignment'),
    status: oneOf(['not_started', 'in_progress', 'ready_to_send', 'submitted'], 'not_started'),
    dueDate: date,
    submissionNote: text(FIELD_LIMITS.assignmentNote),
    weightPct: number(0, 100),
    createdAtMs: createdAt,
  }),
  notes: record({
    ...base,
    courseId: text(128),
    title: requiredText(FIELD_LIMITS.noteTitle),
    lectureDate: optionalDate,
    topics: list(requiredText(60), FIELD_LIMITS.noteTopics),
    content: text(FIELD_LIMITS.noteContent),
    createdAtMs: createdAt,
  }),
};

const COLLECTION_NAMES = Object.keys(READERS) as (keyof Collections)[];

const readPreferences = record<PlannerDataBundle['preferences']>({
  themeMode: oneOf(['light', 'dark', 'system'], DEFAULT_PREFERENCES.themeMode),
  accentHex: (v) => hexColor(v) ?? DEFAULT_PREFERENCES.accentHex,
  weightUnit: oneOf(['kg', 'lb'], DEFAULT_PREFERENCES.weightUnit),
  language: oneOf(['pt-BR', 'en'], DEFAULT_PREFERENCES.language),
  calorieGoal: number(500, 10000, DEFAULT_PREFERENCES.calorieGoal),
  proteinGoal: number(10, 600, DEFAULT_PREFERENCES.proteinGoal),
  carbsGoal: number(10, 1200, DEFAULT_PREFERENCES.carbsGoal),
  fatGoal: number(10, 400, DEFAULT_PREFERENCES.fatGoal),
  waterGoalMl: number(250, 12000, DEFAULT_PREFERENCES.waterGoalMl),
});

export function createBackup(data: PlannerDataBundle, exportedAt: string): string {
  return JSON.stringify({ app: APP_MARKER, version: BACKUP_VERSION, exportedAt, data });
}

/** Reads a backup file. Everything in it is checked, because the file may come from anywhere. */
export function parseBackup(fileText: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(fileText);
  } catch {
    throw new BackupFormatError('The file is not JSON.');
  }
  if (!isObject(raw) || raw.app !== APP_MARKER || !isObject(raw.data)) {
    throw new BackupFormatError('The file is not a Cadence backup.');
  }
  if (raw.version !== BACKUP_VERSION) {
    throw new BackupFormatError(`Unsupported backup version: ${String(raw.version)}`);
  }

  const source = raw.data;
  let skipped = 0;
  const data: Raw = {
    preferences: readPreferences(source.preferences) ?? { ...DEFAULT_PREFERENCES },
  };
  for (const name of COLLECTION_NAMES) {
    const items = Array.isArray(source[name]) ? source[name] : [];
    const good = items.map((item) => READERS[name](item)).filter((item) => item !== undefined);
    skipped += items.length - good.length;
    data[name] = good;
  }
  return {
    data: data as unknown as PlannerDataBundle,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    skipped,
  };
}

export function countItems(data: PlannerDataBundle): number {
  return COLLECTION_NAMES.reduce((sum, name) => sum + data[name].length, 0);
}

/** The order each list is shown in. */
export function sortBundle(bundle: PlannerDataBundle): PlannerDataBundle {
  return {
    preferences: bundle.preferences,
    calendarEvents: [...bundle.calendarEvents].sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        Number(b.allDay) - Number(a.allDay) ||
        a.startTime.localeCompare(b.startTime) ||
        a.createdAtMs - b.createdAtMs,
    ),
    tasks: [...bundle.tasks].sort((a, b) => b.createdAtMs - a.createdAtMs),
    habits: [...bundle.habits].sort((a, b) => a.createdAtMs - b.createdAtMs),
    workouts: [...bundle.workouts].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAtMs - a.createdAtMs,
    ),
    healthSnapshots: [...bundle.healthSnapshots].sort((a, b) => b.date.localeCompare(a.date)),
    meals: [...bundle.meals].sort((a, b) => b.createdAtMs - a.createdAtMs),
    ideas: [...bundle.ideas].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAtMs - a.createdAtMs,
    ),
    courses: [...bundle.courses].sort((a, b) => a.code.localeCompare(b.code)),
    assignments: [...bundle.assignments].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    notes: [...bundle.notes].sort((a, b) => b.lectureDate.localeCompare(a.lectureDate)),
  };
}

function mergeById<T extends { id: string; ownerId: string }>(current: T[], incoming: T[]): T[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

/** Adds backup items to the current data. Same id: the backup wins. Nothing is removed. */
export function mergeBackup(
  current: PlannerDataBundle,
  backup: PlannerDataBundle,
): PlannerDataBundle {
  return sortBundle({
    preferences: backup.preferences,
    calendarEvents: mergeById(current.calendarEvents, backup.calendarEvents),
    tasks: mergeById(current.tasks, backup.tasks),
    habits: mergeById(current.habits, backup.habits),
    workouts: mergeById(current.workouts, backup.workouts),
    healthSnapshots: mergeById(current.healthSnapshots, backup.healthSnapshots),
    meals: mergeById(current.meals, backup.meals),
    ideas: mergeById(current.ideas, backup.ideas),
    courses: mergeById(current.courses, backup.courses),
    assignments: mergeById(current.assignments, backup.assignments),
    notes: mergeById(current.notes, backup.notes),
  });
}
