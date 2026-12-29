import type {
  AppLanguage,
  CalendarEvent,
  CollegeAssignment,
  HabitItem,
  HealthSnapshot,
  MealEntry,
  TaskItem,
  UserPreferences,
  WorkoutExercise,
  WorkoutSession,
} from '../types';

export function toISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, delta: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const msPerDay = 86_400_000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getRollingDays(todayIso: string, count = 7): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(addDays(todayIso, -i));
  }
  return days;
}

export interface MonthCell {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthGrid(year: number, monthZeroIndexed: number): MonthCell[] {
  const firstDay = new Date(year, monthZeroIndexed, 1);
  const startOffset = firstDay.getDay(); // Sunday = 0
  const startDate = new Date(year, monthZeroIndexed, 1 - startOffset);
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i,
    );
    cells.push({
      iso: toISODate(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthZeroIndexed,
    });
  }
  return cells;
}

export function formatRelativeDue(
  dueIso: string,
  todayIso: string,
  language: AppLanguage = 'en',
): {
  label: string;
  tone: 'overdue' | 'today' | 'soon' | 'normal';
} {
  const isPt = language === 'pt-BR';
  if (!dueIso) {
    return { label: isPt ? 'Sem prazo' : 'No due date', tone: 'normal' };
  }
  const diff = daysBetween(todayIso, dueIso);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return {
      label: isPt
        ? abs === 1
          ? '1 dia em atraso'
          : `${abs} dias em atraso`
        : abs === 1
          ? '1 day overdue'
          : `${abs} days overdue`,
      tone: 'overdue',
    };
  }
  if (diff === 0) {
    return { label: isPt ? 'Vence hoje' : 'Due today', tone: 'today' };
  }
  if (diff === 1) {
    return { label: isPt ? 'Vence amanhã' : 'Due tomorrow', tone: 'soon' };
  }
  if (diff <= 3) {
    return { label: isPt ? `Em ${diff} dias` : `In ${diff} days`, tone: 'soon' };
  }
  const dt = parseISODate(dueIso);
  return {
    label: dt.toLocaleDateString(isPt ? 'pt-BR' : 'en-US', { month: 'short', day: 'numeric' }),
    tone: 'normal',
  };
}

export function calculateCurrentStreak(completedDates: string[], todayIso: string): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  let cursor = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  if (!set.has(cursor)) return 0;
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateLongestStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const sorted = Array.from(new Set(completedDates)).sort();
  let longest = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (daysBetween(sorted[i - 1], sorted[i]) === 1) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

export function calculateWeeklyAdherence(
  habit: Pick<HabitItem, 'completedDates' | 'targetDaysPerWeek'>,
  todayIso: string,
): { completedInWindow: number; target: number; pct: number } {
  const rolling = new Set(getRollingDays(todayIso, 7));
  const uniqueDates = new Set(habit.completedDates);
  let completedInWindow = 0;
  rolling.forEach((d) => {
    if (uniqueDates.has(d)) completedInWindow += 1;
  });
  const target = Math.max(1, Math.min(7, habit.targetDaysPerWeek || 1));
  const pct = Math.min(100, Math.round((completedInWindow / target) * 100));
  return { completedInWindow, target, pct };
}

export function calculateExerciseVolume(ex: Pick<WorkoutExercise, 'sets' | 'reps' | 'weight'>): number {
  const sets = Math.max(0, Number(ex.sets) || 0);
  const reps = Math.max(0, Number(ex.reps) || 0);
  const weight = Math.max(0, Number(ex.weight) || 0);
  return Math.round(sets * reps * weight);
}

export function calculateWorkoutVolume(exercises: WorkoutExercise[]): number {
  return exercises.reduce((sum, ex) => sum + calculateExerciseVolume(ex), 0);
}

export function estimateOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  // Epley formula
  return Math.round(weight * (1 + reps / 30));
}

export interface PersonalRecord {
  exerciseName: string;
  bestWeight: number;
  bestReps: number;
  estimated1RM: number;
  date: string;
}

export function extractPersonalRecords(workouts: WorkoutSession[]): PersonalRecord[] {
  const map = new Map<string, PersonalRecord>();
  for (const session of workouts) {
    for (const ex of session.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!key || ex.weight <= 0) continue;
      const e1rm = estimateOneRepMax(ex.weight, ex.reps);
      const current = map.get(key);
      if (!current || e1rm > current.estimated1RM) {
        map.set(key, {
          exerciseName: ex.name.trim(),
          bestWeight: ex.weight,
          bestReps: ex.reps,
          estimated1RM: e1rm,
          date: session.date,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.estimated1RM - a.estimated1RM);
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface DailyMacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function calculateDailyMacros(meals: MealEntry[], dateIso: string): DailyMacroTotals {
  return meals
    .filter((m) => m.date === dateIso)
    .reduce<DailyMacroTotals>(
      (acc, meal) => ({
        calories: acc.calories + Math.max(0, Number(meal.calories) || 0),
        protein: acc.protein + Math.max(0, Number(meal.protein) || 0),
        carbs: acc.carbs + Math.max(0, Number(meal.carbs) || 0),
        fat: acc.fat + Math.max(0, Number(meal.fat) || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
}

export function calculateMacroProgress(consumed: number, goal: number): {
  pct: number;
  remaining: number;
  isOver: boolean;
} {
  const safeGoal = Math.max(1, goal);
  const pct = Math.min(100, Math.round((consumed / safeGoal) * 100));
  const remaining = Math.round(safeGoal - consumed);
  return {
    pct,
    remaining,
    isOver: consumed > safeGoal,
  };
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex);
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export interface AccentPalette {
  hex500: string;
  hex600: string;
  hexTextDark: string;
  hexLinkLight: string;
  hexLinkDark: string;
  softLight: string;
  softDark: string;
  ring: string;
  contrastText: '#FFFFFF' | '#0F172A';
}

export function computeAccentPalette(inputHex: string): AccentPalette {
  const safeHex = isValidHexColor(inputHex) ? inputHex.toUpperCase() : '#2563EB';
  const r = parseInt(safeHex.slice(1, 3), 16);
  const g = parseInt(safeHex.slice(3, 5), 16);
  const b = parseInt(safeHex.slice(5, 7), 16);

  const toHex = (cr: number, cg: number, cb: number) =>
    `#${clampByte(cr).toString(16).padStart(2, '0')}${clampByte(cg).toString(16).padStart(2, '0')}${clampByte(cb).toString(16).padStart(2, '0')}`.toUpperCase();

  // Darken by 14% for hover/600 state
  const hex600 = toHex(r * 0.86, g * 0.86, b * 0.86);

  // Darken by 20% for clickable text in light mode (slightly darker than the normal accent color)
  const hexLinkLight = toHex(r * 0.8, g * 0.8, b * 0.8);

  // Lighten toward white by 34% for crisp dark-mode accent icons/text contrast
  const rDarkText = clampByte(r + (255 - r) * 0.34);
  const gDarkText = clampByte(g + (255 - g) * 0.34);
  const bDarkText = clampByte(b + (255 - b) * 0.34);
  const hexTextDark = toHex(rDarkText, gDarkText, bDarkText);

  // Darken by 14% from dark-mode accent text for clickable text in dark mode (slightly darker while preserving AA contrast)
  const hexLinkDark = toHex(rDarkText * 0.86, gDarkText * 0.86, bDarkText * 0.86);

  // Relative luminance (WCAG 2.1) for contrast-safe foreground text
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  const contrastText = luminance > 0.42 ? '#0F172A' : '#FFFFFF';

  return {
    hex500: safeHex,
    hex600,
    hexTextDark,
    hexLinkLight,
    hexLinkDark,
    softLight: `rgba(${r}, ${g}, ${b}, 0.11)`,
    softDark: `rgba(${r}, ${g}, ${b}, 0.22)`,
    ring: `rgba(${r}, ${g}, ${b}, 0.35)`,
    contrastText,
  };
}

export interface DailyGoalsSummary {
  tasksCompletedToday: number;
  tasksDueTodayOrOpen: number;
  habitsDoneToday: number;
  habitsTotal: number;
  caloriesConsumed: number;
  calorieGoal: number;
  proteinConsumed: number;
  proteinGoal: number;
  stepsToday: number;
  workoutsThisWeek: number;
  upcomingAssignmentsCount: number;
}

export function buildDailyGoalsSummary(params: {
  todayIso: string;
  tasks: TaskItem[];
  habits: HabitItem[];
  meals: MealEntry[];
  workouts: WorkoutSession[];
  todaySnapshot: HealthSnapshot | null;
  assignments: CollegeAssignment[];
  preferences: UserPreferences;
}): DailyGoalsSummary {
  const { todayIso, tasks, habits, meals, workouts, todaySnapshot, assignments, preferences } = params;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const openOrTodayTasks = tasks.length;

  const habitsDoneToday = habits.filter((h) => h.completedDates.includes(todayIso)).length;
  const macros = calculateDailyMacros(meals, todayIso);

  const rolling7 = new Set(getRollingDays(todayIso, 7));
  const workoutsThisWeek = workouts.filter((w) => rolling7.has(w.date)).length;

  const upcomingAssignmentsCount = assignments.filter(
    (a) => a.status !== 'submitted' && daysBetween(todayIso, a.dueDate) <= 7,
  ).length;

  return {
    tasksCompletedToday: completedTasks,
    tasksDueTodayOrOpen: openOrTodayTasks,
    habitsDoneToday,
    habitsTotal: habits.length,
    caloriesConsumed: macros.calories,
    calorieGoal: preferences.calorieGoal,
    proteinConsumed: macros.protein,
    proteinGoal: preferences.proteinGoal,
    stepsToday: todaySnapshot?.steps ?? 0,
    workoutsThisWeek,
    upcomingAssignmentsCount,
  };
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sortCalendarEvents<
  T extends Pick<CalendarEvent, 'date' | 'allDay' | 'startTime' | 'createdAtMs'>,
>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    const timeDiff = (a.startTime || '99:99').localeCompare(b.startTime || '99:99');
    if (timeDiff !== 0) return timeDiff;
    return (a.createdAtMs || 0) - (b.createdAtMs || 0);
  });
}

export function formatHHMMForLocale(hhmm: string, language: AppLanguage): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (language === 'pt-BR') {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function formatCalendarTimeRange(
  event: Pick<CalendarEvent, 'allDay' | 'startTime' | 'endTime'>,
  language: AppLanguage,
  allDayLabel: string,
): string {
  if (event.allDay || !event.startTime) return allDayLabel;
  const start = formatHHMMForLocale(event.startTime, language);
  const end = event.endTime ? formatHHMMForLocale(event.endTime, language) : '';
  return end ? `${start} – ${end}` : start;
}

