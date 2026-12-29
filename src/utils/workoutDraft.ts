import type { WorkoutExercise } from '../types';
import { writeJson, type WritableStorage } from './safeStorage';

const DRAFT_STORAGE_KEY = 'cadence_workout_draft_v1';

/** Clock based on timestamps, so it stays right while Android suspends the app. */
export interface SessionTimer {
  startedAtMs: number | null;
  accumulatedMs: number;
}

export interface WorkoutDraft {
  title: string;
  date: string;
  durationMin: number;
  calories: number;
  notes: string;
  exercises: WorkoutExercise[];
  timer: SessionTimer;
  restEndsAtMs: number | null;
}

export const STOPPED_TIMER: SessionTimer = { startedAtMs: null, accumulatedMs: 0 };

function elapsedMs(timer: SessionTimer, nowMs: number): number {
  const running = timer.startedAtMs === null ? 0 : Math.max(0, nowMs - timer.startedAtMs);
  return timer.accumulatedMs + running;
}

export function elapsedSeconds(timer: SessionTimer, nowMs: number): number {
  return Math.floor(elapsedMs(timer, nowMs) / 1000);
}

export function startTimer(timer: SessionTimer, nowMs: number): SessionTimer {
  return timer.startedAtMs === null ? { ...timer, startedAtMs: nowMs } : timer;
}

export function pauseTimer(timer: SessionTimer, nowMs: number): SessionTimer {
  return { startedAtMs: null, accumulatedMs: elapsedMs(timer, nowMs) };
}

export function remainingSeconds(endsAtMs: number | null, nowMs: number): number {
  return endsAtMs === null ? 0 : Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
}

export function isBlankDraft(
  draft: Pick<WorkoutDraft, 'title' | 'notes' | 'exercises' | 'timer' | 'restEndsAtMs'>,
): boolean {
  return (
    !draft.title.trim() &&
    !draft.notes.trim() &&
    draft.exercises.length === 0 &&
    draft.timer.startedAtMs === null &&
    draft.timer.accumulatedMs === 0 &&
    draft.restEndsAtMs === null
  );
}

export function saveWorkoutDraft(storage: WritableStorage, draft: WorkoutDraft): void {
  writeJson(storage, DRAFT_STORAGE_KEY, draft);
}

export function clearWorkoutDraft(storage: Pick<Storage, 'removeItem'>): void {
  storage.removeItem(DRAFT_STORAGE_KEY);
}

export function loadWorkoutDraft(storage: Pick<Storage, 'getItem'>): WorkoutDraft | null {
  try {
    const draft = JSON.parse(storage.getItem(DRAFT_STORAGE_KEY) ?? 'null') as WorkoutDraft | null;
    const valid =
      draft !== null &&
      typeof draft.title === 'string' &&
      typeof draft.date === 'string' &&
      typeof draft.notes === 'string' &&
      typeof draft.durationMin === 'number' &&
      typeof draft.calories === 'number' &&
      Array.isArray(draft.exercises) &&
      typeof draft.timer?.accumulatedMs === 'number';
    return valid ? draft : null;
  } catch {
    return null;
  }
}
