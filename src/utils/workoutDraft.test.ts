import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearWorkoutDraft,
  elapsedSeconds,
  isBlankDraft,
  loadWorkoutDraft,
  pauseTimer,
  remainingSeconds,
  saveWorkoutDraft,
  startTimer,
  STOPPED_TIMER,
  type WorkoutDraft,
} from './workoutDraft';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const T0 = 1_767_000_000_000;

test('session timer keeps counting while the app is suspended', () => {
  const running = startTimer(STOPPED_TIMER, T0);
  assert.equal(elapsedSeconds(running, T0 + 25 * 60_000), 25 * 60);
});

test('paused session timer stops counting and resumes from where it stopped', () => {
  const paused = pauseTimer(startTimer(STOPPED_TIMER, T0), T0 + 90_000);
  assert.equal(elapsedSeconds(paused, T0 + 999_000), 90);
  const resumed = startTimer(paused, T0 + 1_000_000);
  assert.equal(elapsedSeconds(resumed, T0 + 1_010_000), 100);
});

test('rest countdown is based on its end time and never goes below zero', () => {
  assert.equal(remainingSeconds(T0 + 60_000, T0 + 45_000), 15);
  assert.equal(remainingSeconds(T0 + 60_000, T0 + 75_000), 0);
  assert.equal(remainingSeconds(null, T0), 0);
});

test('workout draft survives leaving the screen, with its running timer', () => {
  const storage = memoryStorage();
  const draft: WorkoutDraft = {
    title: 'Treino de Empurrar',
    date: '2026-12-29',
    durationMin: 50,
    calories: 300,
    notes: 'leve',
    exercises: [{ name: 'Supino', muscleGroup: 'Peito', sets: 4, reps: 8, weight: 60 }],
    timer: startTimer(STOPPED_TIMER, T0),
    restEndsAtMs: T0 + 60_000,
  };
  saveWorkoutDraft(storage, draft);
  assert.deepEqual(loadWorkoutDraft(storage), draft);
});

test('cleared, missing or corrupt workout drafts load as null', () => {
  const storage = memoryStorage();
  assert.equal(loadWorkoutDraft(storage), null);
  storage.setItem('cadence_workout_draft_v1', '{not json');
  assert.equal(loadWorkoutDraft(storage), null);
  storage.setItem('cadence_workout_draft_v1', '{"title":3,"exercises":"x"}');
  assert.equal(loadWorkoutDraft(storage), null);
  storage.setItem('cadence_workout_draft_v1', '{}');
  clearWorkoutDraft(storage);
  assert.equal(storage.getItem('cadence_workout_draft_v1'), null);
});

test('an untouched composer is not worth keeping, but a running timer is', () => {
  const blank = { title: '', notes: ' ', exercises: [], timer: STOPPED_TIMER, restEndsAtMs: null };
  assert.equal(isBlankDraft(blank), true);
  assert.equal(isBlankDraft({ ...blank, timer: startTimer(STOPPED_TIMER, T0) }), false);
  assert.equal(isBlankDraft({ ...blank, title: 'Pernas' }), false);
});
