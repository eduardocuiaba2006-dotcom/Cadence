import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import {
  DEFAULT_PREFERENCES,
  FIELD_LIMITS,
  type CalendarEvent,
  type CalendarEventCategory,
  type CollegeAssignment,
  type CollegeCourse,
  type CollegeNote,
  type HabitItem,
  type HealthSnapshot,
  type IdeaItem,
  type MealEntry,
  type PlannerDataBundle,
  type TaskItem,
  type UserPreferences,
  type WorkoutSession,
} from '../types';
import { mergeBackup, sortBundle } from '../utils/backup';
import { generateSafeId, isValidHexColor } from '../utils/plannerMath';
import { writeJson } from '../utils/safeStorage';
import { db, handleFirestoreError, OperationType } from './firebase';

const SANDBOX_STORAGE_KEY = 'cadence_local_sandbox_v1';
const DEVICE_MODE_KEY = 'cadence_device_mode_v1';

export function isLocalDevicePreferenceEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DEVICE_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setLocalDevicePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(DEVICE_MODE_KEY, '1');
    } else {
      window.localStorage.removeItem(DEVICE_MODE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function isLocalSandboxMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  if (isLocalDevicePreferenceEnabled()) return true;
  const host = window.location.hostname;
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const params = new URLSearchParams(window.location.search);
  return isLocalHost && params.get('autostart') === '1';
}

function loadSandboxBundle(): PlannerDataBundle {
  const empty: PlannerDataBundle = {
    preferences: { ...DEFAULT_PREFERENCES },
    calendarEvents: [],
    tasks: [],
    habits: [],
    workouts: [],
    healthSnapshots: [],
    meals: [],
    ideas: [],
    courses: [],
    assignments: [],
    notes: [],
  };
  try {
    const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PlannerDataBundle>;
    return {
      ...empty,
      ...parsed,
      preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
    };
  } catch {
    return empty;
  }
}

function saveSandboxBundle(bundle: PlannerDataBundle): void {
  writeJson(window.localStorage, SANDBOX_STORAGE_KEY, bundle);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeText(text: string, maxLen: number): string {
  return text.trim().slice(0, maxLen);
}

function clampNum(n: number, min: number, max: number): number {
  const parsed = Number(n);
  if (!Number.isFinite(parsed)) return min;
  return Math.max(min, Math.min(max, parsed));
}

async function listOwnerCollection<T>(
  uid: string,
  subcollection: string,
  mapDoc: (id: string, data: Record<string, unknown>) => T,
): Promise<T[]> {
  const path = `users/${uid}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollection),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllPlannerData(
  uid: string,
  sandbox: boolean,
): Promise<PlannerDataBundle> {
  if (sandbox) {
    return loadSandboxBundle();
  }

  let preferences: UserPreferences = { ...DEFAULT_PREFERENCES };
  const prefPath = `users/${uid}/preferences/main`;
  try {
    const prefSnap = await getDoc(doc(db, 'users', uid, 'preferences', 'main'));
    if (prefSnap.exists()) {
      const d = prefSnap.data() as Partial<UserPreferences>;
      preferences = {
        themeMode: d.themeMode || DEFAULT_PREFERENCES.themeMode,
        accentHex: isValidHexColor(d.accentHex || '')
          ? (d.accentHex as string)
          : DEFAULT_PREFERENCES.accentHex,
        weightUnit: d.weightUnit || DEFAULT_PREFERENCES.weightUnit,
        language: d.language === 'en' ? 'en' : 'pt-BR',
        calorieGoal: clampNum(d.calorieGoal ?? DEFAULT_PREFERENCES.calorieGoal, 500, 10000),
        proteinGoal: clampNum(d.proteinGoal ?? DEFAULT_PREFERENCES.proteinGoal, 10, 600),
        carbsGoal: clampNum(d.carbsGoal ?? DEFAULT_PREFERENCES.carbsGoal, 10, 1200),
        fatGoal: clampNum(d.fatGoal ?? DEFAULT_PREFERENCES.fatGoal, 10, 400),
        waterGoalMl: clampNum(d.waterGoalMl ?? DEFAULT_PREFERENCES.waterGoalMl, 250, 12000),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  const [
    calendarEvents,
    tasks,
    habits,
    workouts,
    healthSnapshots,
    meals,
    ideas,
    courses,
    assignments,
    notes,
  ] = await Promise.all([
    listOwnerCollection<CalendarEvent>(uid, 'calendarEvents', (id, d) => ({
      id,
      ownerId: String(d.ownerId || uid),
      title: String(d.title || ''),
      date: String(d.date || ''),
      startTime: String(d.startTime || ''),
      endTime: String(d.endTime || ''),
      allDay: Boolean(d.allDay),
      category: (d.category as CalendarEventCategory) || 'Personal',
      location: String(d.location || ''),
      notes: String(d.notes || ''),
      createdAtMs: toMs(d.createdAt),
    })),
    listOwnerCollection<TaskItem>(uid, 'tasks', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        notes: String(d.notes || ''),
        dueDate: String(d.dueDate || ''),
        priority: (d.priority as TaskItem['priority']) || 'medium',
        category: (d.category as TaskItem['category']) || 'Personal',
        completed: Boolean(d.completed),
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<HabitItem>(uid, 'habits', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        name: String(d.name || ''),
        category: (d.category as HabitItem['category']) || 'Health',
        targetDaysPerWeek: Number(d.targetDaysPerWeek || 5),
        completedDates: Array.isArray(d.completedDates) ? (d.completedDates as string[]) : [],
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<WorkoutSession>(uid, 'workouts', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        date: String(d.date || ''),
        durationMin: Number(d.durationMin || 0),
        caloriesBurned: Number(d.caloriesBurned || 0),
        source: (d.source as WorkoutSession['source']) || 'manual',
        notes: String(d.notes || ''),
        exercises: Array.isArray(d.exercises) ? (d.exercises as WorkoutSession['exercises']) : [],
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<HealthSnapshot>(uid, 'healthSnapshots', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        date: String(d.date || id),
        steps: Number(d.steps || 0),
        activeCalories: Number(d.activeCalories || 0),
        sleepHours: Number(d.sleepHours || 0),
        restingHr: Number(d.restingHr || 0),
        waterMl: Number(d.waterMl || 0),
        source: (d.source as HealthSnapshot['source']) || 'manual',
      })),
      listOwnerCollection<MealEntry>(uid, 'meals', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        name: String(d.name || ''),
        date: String(d.date || ''),
        mealType: (d.mealType as MealEntry['mealType']) || 'Lunch',
        calories: Number(d.calories || 0),
        protein: Number(d.protein || 0),
        carbs: Number(d.carbs || 0),
        fat: Number(d.fat || 0),
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<IdeaItem>(uid, 'ideas', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        title: String(d.title || ''),
        kind: (d.kind as IdeaItem['kind']) || 'Idea',
        body: String(d.body || ''),
        swatches: Array.isArray(d.swatches) ? (d.swatches as string[]) : [],
        sketchStrokes: Array.isArray(d.sketchStrokes)
          ? (d.sketchStrokes as IdeaItem['sketchStrokes'])
          : [],
        pinned: Boolean(d.pinned),
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<CollegeCourse>(uid, 'courses', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        code: String(d.code || ''),
        name: String(d.name || ''),
        professor: String(d.professor || ''),
        schedule: String(d.schedule || ''),
        credits: Number(d.credits || 3),
        semester: String(d.semester || ''),
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<CollegeAssignment>(uid, 'assignments', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        courseId: String(d.courseId || ''),
        title: String(d.title || ''),
        kind: (d.kind as CollegeAssignment['kind']) || 'Assignment',
        status: (d.status as CollegeAssignment['status']) || 'not_started',
        dueDate: String(d.dueDate || ''),
        submissionNote: String(d.submissionNote || ''),
        weightPct: Number(d.weightPct || 0),
        createdAtMs: toMs(d.createdAt),
      })),
      listOwnerCollection<CollegeNote>(uid, 'notes', (id, d) => ({
        id,
        ownerId: String(d.ownerId || uid),
        courseId: String(d.courseId || 'general'),
        title: String(d.title || ''),
        lectureDate: String(d.lectureDate || ''),
        topics: Array.isArray(d.topics) ? (d.topics as string[]) : [],
        content: String(d.content || ''),
        createdAtMs: toMs(d.createdAt),
      })),
    ]);

  return sortBundle({
    preferences,
    calendarEvents,
    tasks,
    habits,
    workouts,
    healthSnapshots,
    meals,
    ideas,
    courses,
    assignments,
    notes,
  });
}

/** Adds a backup to the data stored on this device. */
export function importIntoDevice(backup: PlannerDataBundle): void {
  saveSandboxBundle(mergeBackup(loadSandboxBundle(), backup));
}

export async function savePreferences(
  uid: string,
  prefs: UserPreferences,
  sandbox: boolean,
): Promise<UserPreferences> {
  const clean: UserPreferences = {
    themeMode: prefs.themeMode,
    accentHex: isValidHexColor(prefs.accentHex) ? prefs.accentHex.toUpperCase() : '#2563EB',
    weightUnit: prefs.weightUnit,
    language: prefs.language === 'en' ? 'en' : 'pt-BR',
    calorieGoal: Math.round(clampNum(prefs.calorieGoal, 500, 10000)),
    proteinGoal: Math.round(clampNum(prefs.proteinGoal, 10, 600)),
    carbsGoal: Math.round(clampNum(prefs.carbsGoal, 10, 1200)),
    fatGoal: Math.round(clampNum(prefs.fatGoal, 10, 400)),
    waterGoalMl: Math.round(clampNum(prefs.waterGoalMl, 250, 12000)),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.preferences = clean;
    saveSandboxBundle(bundle);
    return clean;
  }

  const path = `users/${uid}/preferences/main`;
  try {
    const ref = doc(db, 'users', uid, 'preferences', 'main');
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function sanitizeTime(val: string, allDay: boolean): string {
  if (allDay) return '';
  return /^[0-2]\d:[0-5]\d$/.test(val) ? val : '';
}

function sanitizeEventCategory(val: string): CalendarEventCategory {
  if (val === 'Personal' || val === 'College' || val === 'Fitness' || val === 'Work' || val === 'Other') {
    return val;
  }
  return 'Personal';
}

export async function createCalendarEvent(
  uid: string,
  input: Omit<CalendarEvent, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<CalendarEvent> {
  const id = generateSafeId('ev');
  const allDay = Boolean(input.allDay);
  const item: CalendarEvent = {
    id,
    ownerId: uid,
    title: sanitizeText(input.title, FIELD_LIMITS.eventTitle),
    date: /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : '',
    startTime: sanitizeTime(input.startTime, allDay),
    endTime: sanitizeTime(input.endTime, allDay),
    allDay,
    category: sanitizeEventCategory(input.category),
    location: sanitizeText(input.location, FIELD_LIMITS.eventLocation),
    notes: sanitizeText(input.notes, FIELD_LIMITS.eventNotes),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.calendarEvents = [...bundle.calendarEvents, item];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/calendarEvents/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'calendarEvents', id), {
      ownerId: uid,
      title: item.title,
      date: item.date,
      startTime: item.startTime,
      endTime: item.endTime,
      allDay: item.allDay,
      category: item.category,
      location: item.location,
      notes: item.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCalendarEvent(
  uid: string,
  event: CalendarEvent,
  sandbox: boolean,
): Promise<CalendarEvent> {
  const allDay = Boolean(event.allDay);
  const clean: CalendarEvent = {
    ...event,
    title: sanitizeText(event.title, FIELD_LIMITS.eventTitle),
    date: /^\d{4}-\d{2}-\d{2}$/.test(event.date) ? event.date : '',
    startTime: sanitizeTime(event.startTime, allDay),
    endTime: sanitizeTime(event.endTime, allDay),
    allDay,
    category: sanitizeEventCategory(event.category),
    location: sanitizeText(event.location, FIELD_LIMITS.eventLocation),
    notes: sanitizeText(event.notes, FIELD_LIMITS.eventNotes),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.calendarEvents = bundle.calendarEvents.map((e) => (e.id === clean.id ? clean : e));
    saveSandboxBundle(bundle);
    return clean;
  }

  const path = `users/${uid}/calendarEvents/${clean.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'calendarEvents', clean.id), {
      title: clean.title,
      date: clean.date,
      startTime: clean.startTime,
      endTime: clean.endTime,
      allDay: clean.allDay,
      category: clean.category,
      location: clean.location,
      notes: clean.notes,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCalendarEvent(
  uid: string,
  eventId: string,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.calendarEvents = bundle.calendarEvents.filter((e) => e.id !== eventId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/calendarEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'calendarEvents', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTask(
  uid: string,
  input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<TaskItem> {
  const id = generateSafeId('task');
  const item: TaskItem = {
    id,
    ownerId: uid,
    title: sanitizeText(input.title, FIELD_LIMITS.taskTitle),
    notes: sanitizeText(input.notes, FIELD_LIMITS.taskNotes),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) ? input.dueDate : '',
    priority: input.priority,
    category: input.category,
    completed: Boolean(input.completed),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.tasks = [item, ...bundle.tasks];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/tasks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', id), {
      ownerId: uid,
      title: item.title,
      notes: item.notes,
      dueDate: item.dueDate,
      priority: item.priority,
      category: item.category,
      completed: item.completed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskCompleted(
  uid: string,
  taskId: string,
  completed: boolean,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.tasks = bundle.tasks.map((t) => (t.id === taskId ? { ...t, completed } : t));
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTask(
  uid: string,
  task: TaskItem,
  sandbox: boolean,
): Promise<TaskItem> {
  const clean: TaskItem = {
    ...task,
    title: sanitizeText(task.title, FIELD_LIMITS.taskTitle),
    notes: sanitizeText(task.notes, FIELD_LIMITS.taskNotes),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) ? task.dueDate : '',
  };
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.tasks = bundle.tasks.map((t) => (t.id === clean.id ? clean : t));
    saveSandboxBundle(bundle);
    return clean;
  }
  const path = `users/${uid}/tasks/${clean.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', clean.id), {
      title: clean.title,
      notes: clean.notes,
      dueDate: clean.dueDate,
      priority: clean.priority,
      category: clean.category,
      completed: clean.completed,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(uid: string, taskId: string, sandbox: boolean): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.tasks = bundle.tasks.filter((t) => t.id !== taskId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createHabit(
  uid: string,
  input: Omit<HabitItem, 'id' | 'ownerId' | 'createdAtMs' | 'completedDates'>,
  sandbox: boolean,
): Promise<HabitItem> {
  const id = generateSafeId('habit');
  const item: HabitItem = {
    id,
    ownerId: uid,
    name: sanitizeText(input.name, FIELD_LIMITS.habitName),
    category: input.category,
    targetDaysPerWeek: Math.round(clampNum(input.targetDaysPerWeek, 1, 7)),
    completedDates: [],
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.habits = [...bundle.habits, item];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/habits/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'habits', id), {
      ownerId: uid,
      name: item.name,
      category: item.category,
      targetDaysPerWeek: item.targetDaysPerWeek,
      completedDates: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHabitDates(
  uid: string,
  habitId: string,
  completedDates: string[],
  sandbox: boolean,
): Promise<string[]> {
  const cleanDates = Array.from(
    new Set(completedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))),
  )
    .sort()
    .slice(-400);

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.habits = bundle.habits.map((h) =>
      h.id === habitId ? { ...h, completedDates: cleanDates } : h,
    );
    saveSandboxBundle(bundle);
    return cleanDates;
  }

  const path = `users/${uid}/habits/${habitId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'habits', habitId), {
      completedDates: cleanDates,
      updatedAt: serverTimestamp(),
    });
    return cleanDates;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHabit(uid: string, habitId: string, sandbox: boolean): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.habits = bundle.habits.filter((h) => h.id !== habitId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createWorkout(
  uid: string,
  input: Omit<WorkoutSession, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<WorkoutSession> {
  const id = generateSafeId('workout');
  const item: WorkoutSession = {
    id,
    ownerId: uid,
    title: sanitizeText(input.title, FIELD_LIMITS.workoutTitle),
    date: input.date,
    durationMin: Math.round(clampNum(input.durationMin, 0, 1440)),
    caloriesBurned: Math.round(clampNum(input.caloriesBurned, 0, 10000)),
    source: input.source,
    notes: sanitizeText(input.notes, FIELD_LIMITS.workoutNotes),
    exercises: input.exercises.slice(0, 40),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.workouts = [item, ...bundle.workouts];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/workouts/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workouts', id), {
      ownerId: uid,
      title: item.title,
      date: item.date,
      durationMin: item.durationMin,
      caloriesBurned: item.caloriesBurned,
      source: item.source,
      notes: item.notes,
      exercises: item.exercises,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWorkout(
  uid: string,
  workoutId: string,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.workouts = bundle.workouts.filter((w) => w.id !== workoutId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertHealthSnapshot(
  uid: string,
  input: Omit<HealthSnapshot, 'id' | 'ownerId'>,
  sandbox: boolean,
): Promise<HealthSnapshot> {
  const snapshotId = input.date;
  const item: HealthSnapshot = {
    id: snapshotId,
    ownerId: uid,
    date: snapshotId,
    steps: Math.round(clampNum(input.steps, 0, 200000)),
    activeCalories: Math.round(clampNum(input.activeCalories, 0, 20000)),
    sleepHours: Number(clampNum(input.sleepHours, 0, 24).toFixed(1)),
    restingHr: Math.round(clampNum(input.restingHr, 0, 250)),
    waterMl: Math.round(clampNum(input.waterMl, 0, 20000)),
    source: input.source,
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    const rest = bundle.healthSnapshots.filter((s) => s.date !== snapshotId);
    bundle.healthSnapshots = [item, ...rest].sort((a, b) => b.date.localeCompare(a.date));
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/healthSnapshots/${snapshotId}`;
  try {
    const ref = doc(db, 'users', uid, 'healthSnapshots', snapshotId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        steps: item.steps,
        activeCalories: item.activeCalories,
        sleepHours: item.sleepHours,
        restingHr: item.restingHr,
        waterMl: item.waterMl,
        source: item.source,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: item.date,
        steps: item.steps,
        activeCalories: item.activeCalories,
        sleepHours: item.sleepHours,
        restingHr: item.restingHr,
        waterMl: item.waterMl,
        source: item.source,
        updatedAt: serverTimestamp(),
      });
    }
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createMeal(
  uid: string,
  input: Omit<MealEntry, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<MealEntry> {
  const id = generateSafeId('meal');
  const item: MealEntry = {
    id,
    ownerId: uid,
    name: sanitizeText(input.name, FIELD_LIMITS.mealName),
    date: input.date,
    mealType: input.mealType,
    calories: Math.round(clampNum(input.calories, 0, 10000)),
    protein: Math.round(clampNum(input.protein, 0, 1000)),
    carbs: Math.round(clampNum(input.carbs, 0, 1000)),
    fat: Math.round(clampNum(input.fat, 0, 1000)),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.meals = [item, ...bundle.meals];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/meals/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'meals', id), {
      ownerId: uid,
      name: item.name,
      date: item.date,
      mealType: item.mealType,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMeal(uid: string, mealId: string, sandbox: boolean): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.meals = bundle.meals.filter((m) => m.id !== mealId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/meals/${mealId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'meals', mealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createIdea(
  uid: string,
  input: Omit<IdeaItem, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<IdeaItem> {
  const id = generateSafeId('idea');
  const item: IdeaItem = {
    id,
    ownerId: uid,
    title: sanitizeText(input.title, FIELD_LIMITS.ideaTitle),
    kind: input.kind,
    body: sanitizeText(input.body, FIELD_LIMITS.ideaBody),
    swatches: input.swatches.filter(isValidHexColor).slice(0, FIELD_LIMITS.ideaSwatches),
    sketchStrokes: input.sketchStrokes.slice(0, FIELD_LIMITS.ideaStrokes),
    pinned: Boolean(input.pinned),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.ideas = [item, ...bundle.ideas];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/ideas/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'ideas', id), {
      ownerId: uid,
      title: item.title,
      kind: item.kind,
      body: item.body,
      swatches: item.swatches,
      sketchStrokes: item.sketchStrokes,
      pinned: item.pinned,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleIdeaPinned(
  uid: string,
  ideaId: string,
  pinned: boolean,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.ideas = bundle.ideas.map((i) => (i.id === ideaId ? { ...i, pinned } : i));
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/ideas/${ideaId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'ideas', ideaId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIdea(uid: string, ideaId: string, sandbox: boolean): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.ideas = bundle.ideas.filter((i) => i.id !== ideaId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/ideas/${ideaId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'ideas', ideaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCourse(
  uid: string,
  input: Omit<CollegeCourse, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<CollegeCourse> {
  const id = generateSafeId('course');
  const item: CollegeCourse = {
    id,
    ownerId: uid,
    code: sanitizeText(input.code, FIELD_LIMITS.courseCode).toUpperCase(),
    name: sanitizeText(input.name, FIELD_LIMITS.courseName),
    professor: sanitizeText(input.professor, FIELD_LIMITS.courseProfessor),
    schedule: sanitizeText(input.schedule, FIELD_LIMITS.courseSchedule),
    credits: Number(clampNum(input.credits, 0, 20)),
    semester: sanitizeText(input.semester, FIELD_LIMITS.courseSemester),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.courses = [...bundle.courses, item];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/courses/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'courses', id), {
      ownerId: uid,
      code: item.code,
      name: item.name,
      professor: item.professor,
      schedule: item.schedule,
      credits: item.credits,
      semester: item.semester,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCourse(
  uid: string,
  courseId: string,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.courses = bundle.courses.filter((c) => c.id !== courseId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAssignment(
  uid: string,
  input: Omit<CollegeAssignment, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<CollegeAssignment> {
  const id = generateSafeId('asgn');
  const item: CollegeAssignment = {
    id,
    ownerId: uid,
    courseId: input.courseId,
    title: sanitizeText(input.title, FIELD_LIMITS.assignmentTitle),
    kind: input.kind,
    status: input.status,
    dueDate: input.dueDate,
    submissionNote: sanitizeText(input.submissionNote, FIELD_LIMITS.assignmentNote),
    weightPct: Number(clampNum(input.weightPct, 0, 100)),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.assignments = [...bundle.assignments, item].sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate),
    );
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/assignments/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'assignments', id), {
      ownerId: uid,
      courseId: item.courseId,
      title: item.title,
      kind: item.kind,
      status: item.status,
      dueDate: item.dueDate,
      submissionNote: item.submissionNote,
      weightPct: item.weightPct,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAssignmentStatus(
  uid: string,
  assignmentId: string,
  status: CollegeAssignment['status'],
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.assignments = bundle.assignments.map((a) =>
      a.id === assignmentId ? { ...a, status } : a,
    );
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/assignments/${assignmentId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'assignments', assignmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAssignment(
  uid: string,
  assignmentId: string,
  sandbox: boolean,
): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.assignments = bundle.assignments.filter((a) => a.id !== assignmentId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/assignments/${assignmentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'assignments', assignmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createNote(
  uid: string,
  input: Omit<CollegeNote, 'id' | 'ownerId' | 'createdAtMs'>,
  sandbox: boolean,
): Promise<CollegeNote> {
  const id = generateSafeId('note');
  const item: CollegeNote = {
    id,
    ownerId: uid,
    courseId: input.courseId || 'general',
    title: sanitizeText(input.title, FIELD_LIMITS.noteTitle),
    lectureDate: input.lectureDate,
    topics: input.topics
      .map((t) => sanitizeText(t, 60))
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.noteTopics),
    content: sanitizeText(input.content, FIELD_LIMITS.noteContent),
    createdAtMs: Date.now(),
  };

  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.notes = [item, ...bundle.notes];
    saveSandboxBundle(bundle);
    return item;
  }

  const path = `users/${uid}/notes/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', id), {
      ownerId: uid,
      courseId: item.courseId,
      title: item.title,
      lectureDate: item.lectureDate,
      topics: item.topics,
      content: item.content,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNote(
  uid: string,
  note: CollegeNote,
  sandbox: boolean,
): Promise<CollegeNote> {
  const clean: CollegeNote = {
    ...note,
    title: sanitizeText(note.title, FIELD_LIMITS.noteTitle),
    topics: note.topics
      .map((t) => sanitizeText(t, 60))
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.noteTopics),
    content: sanitizeText(note.content, FIELD_LIMITS.noteContent),
  };
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.notes = bundle.notes.map((n) => (n.id === clean.id ? clean : n));
    saveSandboxBundle(bundle);
    return clean;
  }
  const path = `users/${uid}/notes/${clean.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', clean.id), {
      courseId: clean.courseId,
      title: clean.title,
      lectureDate: clean.lectureDate,
      topics: clean.topics,
      content: clean.content,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNote(uid: string, noteId: string, sandbox: boolean): Promise<void> {
  if (sandbox) {
    const bundle = loadSandboxBundle();
    bundle.notes = bundle.notes.filter((n) => n.id !== noteId);
    saveSandboxBundle(bundle);
    return;
  }
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
