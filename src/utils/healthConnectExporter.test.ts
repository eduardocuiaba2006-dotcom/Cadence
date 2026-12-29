import test from 'node:test';
import assert from 'node:assert/strict';
import type { WorkoutSession } from '../types';
import {
  buildHealthConnectBundle,
  buildWorkoutExportFilename,
  buildWorkoutsTcxXml,
  escapeXml,
  inferHealthConnectExerciseType,
  inferTcxSport,
} from './healthConnectExporter';

const SAMPLE_PUSH_WORKOUT: WorkoutSession = {
  id: 'workout_abc123',
  ownerId: 'user_1',
  title: 'Upper Push & Shoulders',
  date: '2026-12-26',
  durationMin: 50,
  caloriesBurned: 360,
  source: 'manual',
  notes: 'Controlled eccentric, RPE 8',
  exercises: [
    { name: 'Barbell Bench Press', muscleGroup: 'Chest', sets: 4, reps: 8, weight: 75 },
    { name: 'Overhead Press', muscleGroup: 'Shoulders', sets: 3, reps: 10, weight: 40 },
  ],
  createdAtMs: 1766700000000,
};

const SAMPLE_RUN_WORKOUT: WorkoutSession = {
  id: 'workout_run99',
  ownerId: 'user_1',
  title: 'Morning 5K Run',
  date: '2026-12-26',
  durationMin: 28,
  caloriesBurned: 310,
  source: 'manual',
  notes: 'Steady zone 2 pace',
  exercises: [],
  createdAtMs: 1766700000000,
};

test('infers Health Connect exercise types and TCX sports accurately', () => {
  assert.equal(inferHealthConnectExerciseType(SAMPLE_PUSH_WORKOUT), 'EXERCISE_TYPE_WEIGHTLIFTING');
  assert.equal(inferHealthConnectExerciseType(SAMPLE_RUN_WORKOUT), 'EXERCISE_TYPE_RUNNING');
  assert.equal(inferTcxSport('EXERCISE_TYPE_RUNNING'), 'Running');
  assert.equal(inferTcxSport('EXERCISE_TYPE_CYCLING'), 'Biking');
  assert.equal(inferTcxSport('EXERCISE_TYPE_WEIGHTLIFTING'), 'Other');
});

test('builds valid Android Health Connect ExerciseSessionRecord JSON bundle', () => {
  const bundle = buildHealthConnectBundle(
    [SAMPLE_PUSH_WORKOUT],
    'kg',
    '2026-12-26T18:00:00.000Z',
  );
  assert.equal(bundle.schema, 'android.health.connect.export.v1');
  assert.equal(bundle.records.length, 1);
  assert.equal(bundle.activeCaloriesRecords.length, 1);

  const rec = bundle.records[0];
  assert.equal(rec.recordType, 'ExerciseSession');
  assert.equal(rec.clientRecordId, 'cadence:workout_abc123');
  assert.equal(rec.exerciseType, 'EXERCISE_TYPE_WEIGHTLIFTING');
  assert.equal(rec.durationMinutes, 50);
  assert.equal(rec.activeCaloriesBurnedKcal, 360);
  assert.equal(rec.segments.length, 2);
  assert.equal(rec.segments[0].load.unit, 'kg');
  assert.match(rec.notes, /Barbell Bench Press/);
  assert.match(rec.notes, /Total Volume: 3,600 kg/);
});

test('builds standards-compliant XML-escaped TCX activity file', () => {
  const xml = buildWorkoutsTcxXml([SAMPLE_PUSH_WORKOUT, SAMPLE_RUN_WORKOUT], 'kg');
  assert.match(xml, /<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<Activity Sport="Other">/);
  assert.match(xml, /<Activity Sport="Running">/);
  assert.match(xml, /<TotalTimeSeconds>3000<\/TotalTimeSeconds>/);
  assert.match(xml, /<Calories>360<\/Calories>/);
  assert.match(xml, /Upper Push &amp; Shoulders/);
  assert.equal(escapeXml('A & B <C>'), 'A &amp; B &lt;C&gt;');
});

test('generates clean slugified export filenames', () => {
  assert.equal(
    buildWorkoutExportFilename('Upper Push & Shoulders!', '2026-12-26', 'tcx'),
    'cadence-upper-push-shoulders-2026-12-26.tcx',
  );
});
