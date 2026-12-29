import type { WeightUnit, WorkoutSession } from '../types';
import { calculateWorkoutVolume } from './plannerMath';

export type HealthConnectExerciseType =
  | 'EXERCISE_TYPE_WEIGHTLIFTING'
  | 'EXERCISE_TYPE_STRENGTH_TRAINING'
  | 'EXERCISE_TYPE_CALISTHENICS'
  | 'EXERCISE_TYPE_RUNNING'
  | 'EXERCISE_TYPE_CYCLING'
  | 'EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING'
  | 'EXERCISE_TYPE_YOGA'
  | 'EXERCISE_TYPE_WALKING'
  | 'EXERCISE_TYPE_WORKOUT';

export type TcxSportType = 'Running' | 'Biking' | 'Other';

export interface HealthConnectExerciseRecord {
  recordType: 'ExerciseSession';
  clientRecordId: string;
  title: string;
  exerciseType: HealthConnectExerciseType;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  activeCaloriesBurnedKcal: number;
  notes: string;
  segments: {
    segmentType: string;
    repetitions: number;
    sets: number;
    load: { value: number; unit: WeightUnit };
    muscleGroup: string;
  }[];
  metadata: {
    recordingMethod: 'RECORDING_METHOD_MANUAL_ENTRY';
    sourceApp: 'Cadence Planner';
  };
}

export interface HealthConnectExportBundle {
  schema: 'android.health.connect.export.v1';
  exportedAt: string;
  sourceApp: 'Cadence Planner';
  records: HealthConnectExerciseRecord[];
  activeCaloriesRecords: {
    recordType: 'ActiveCaloriesBurned';
    clientRecordId: string;
    startTime: string;
    endTime: string;
    energyKcal: number;
  }[];
}

export function inferHealthConnectExerciseType(
  workout: Pick<WorkoutSession, 'title' | 'exercises'>,
): HealthConnectExerciseType {
  const text = `${workout.title} ${workout.exercises.map((e) => `${e.name} ${e.muscleGroup}`).join(' ')}`.toLowerCase();

  if (/\b(run|running|jog|5k|10k|sprint|treadmill)\b/.test(text)) {
    return 'EXERCISE_TYPE_RUNNING';
  }
  if (/\b(cycle|cycling|bike|biking|spin)\b/.test(text)) {
    return 'EXERCISE_TYPE_CYCLING';
  }
  if (/\b(hiit|interval|circuit|metcon|conditioning|tabata)\b/.test(text)) {
    return 'EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING';
  }
  if (/\b(yoga|pilates|mobility|stretch)\b/.test(text)) {
    return 'EXERCISE_TYPE_YOGA';
  }
  if (/\b(walk|walking|hike|hiking)\b/.test(text)) {
    return 'EXERCISE_TYPE_WALKING';
  }
  if (/\b(calisthenics|bodyweight|pull-up|push-up|dip)\b/.test(text) && workout.exercises.every((e) => e.weight === 0)) {
    return 'EXERCISE_TYPE_CALISTHENICS';
  }
  if (workout.exercises.some((e) => e.weight > 0) || /\b(barbell|dumbbell|bench|squat|deadlift|hypertrophy|push|pull|legs|upper|lower|chest|back|shoulders|arms)\b/.test(text)) {
    return 'EXERCISE_TYPE_WEIGHTLIFTING';
  }
  if (workout.exercises.length > 0) {
    return 'EXERCISE_TYPE_STRENGTH_TRAINING';
  }
  return 'EXERCISE_TYPE_WORKOUT';
}

export function inferTcxSport(exerciseType: HealthConnectExerciseType): TcxSportType {
  if (exerciseType === 'EXERCISE_TYPE_RUNNING') return 'Running';
  if (exerciseType === 'EXERCISE_TYPE_CYCLING') return 'Biking';
  return 'Other';
}

function buildSessionWindow(dateIso: string, durationMin: number): { startIso: string; endIso: string; seconds: number } {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? dateIso : new Date().toISOString().slice(0, 10);
  const start = new Date(`${safeDate}T17:00:00.000Z`);
  const safeDurationMin = Math.max(1, Math.round(durationMin || 30));
  const end = new Date(start.getTime() + safeDurationMin * 60_000);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    seconds: safeDurationMin * 60,
  };
}

function formatExerciseSummary(workout: WorkoutSession, weightUnit: WeightUnit): string {
  const parts: string[] = [];
  if (workout.notes.trim()) {
    parts.push(workout.notes.trim());
  }
  if (workout.exercises.length > 0) {
    const lines = workout.exercises.map(
      (ex) =>
        `${ex.name} (${ex.muscleGroup}): ${ex.sets}x${ex.reps}${ex.weight > 0 ? ` @ ${ex.weight}${weightUnit}` : ' BW'}`,
    );
    const totalVol = calculateWorkoutVolume(workout.exercises);
    parts.push(lines.join(' | '));
    if (totalVol > 0) {
      parts.push(`Total Volume: ${totalVol.toLocaleString('en-US')} ${weightUnit}`);
    }
  }
  return parts.join('\n').trim();
}

export function buildHealthConnectBundle(
  workouts: WorkoutSession[],
  weightUnit: WeightUnit,
  exportedAtIso = new Date().toISOString(),
): HealthConnectExportBundle {
  const records: HealthConnectExerciseRecord[] = [];
  const activeCaloriesRecords: HealthConnectExportBundle['activeCaloriesRecords'] = [];

  for (const w of workouts) {
    const { startIso, endIso } = buildSessionWindow(w.date, w.durationMin);
    const exerciseType = inferHealthConnectExerciseType(w);
    const durationMinutes = Math.max(1, Math.round(w.durationMin || 30));
    const kcal = Math.max(0, Math.round(w.caloriesBurned || 0));

    records.push({
      recordType: 'ExerciseSession',
      clientRecordId: `cadence:${w.id}`,
      title: w.title,
      exerciseType,
      startTime: startIso,
      endTime: endIso,
      durationMinutes,
      activeCaloriesBurnedKcal: kcal,
      notes: formatExerciseSummary(w, weightUnit),
      segments: w.exercises.map((ex) => ({
        segmentType: ex.name,
        repetitions: ex.reps,
        sets: ex.sets,
        load: { value: ex.weight, unit: weightUnit },
        muscleGroup: ex.muscleGroup,
      })),
      metadata: {
        recordingMethod: 'RECORDING_METHOD_MANUAL_ENTRY',
        sourceApp: 'Cadence Planner',
      },
    });

    if (kcal > 0) {
      activeCaloriesRecords.push({
        recordType: 'ActiveCaloriesBurned',
        clientRecordId: `cadence:${w.id}:kcal`,
        startTime: startIso,
        endTime: endIso,
        energyKcal: kcal,
      });
    }
  }

  return {
    schema: 'android.health.connect.export.v1',
    exportedAt: exportedAtIso,
    sourceApp: 'Cadence Planner',
    records,
    activeCaloriesRecords,
  };
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildWorkoutsTcxXml(workouts: WorkoutSession[], weightUnit: WeightUnit): string {
  const activityBlocks = workouts
    .map((w) => {
      const { startIso, seconds } = buildSessionWindow(w.date, w.durationMin);
      const exerciseType = inferHealthConnectExerciseType(w);
      const sport = inferTcxSport(exerciseType);
      const kcal = Math.max(0, Math.round(w.caloriesBurned || 0));
      const notesBody = [w.title, formatExerciseSummary(w, weightUnit)].filter(Boolean).join('\n');

      return [
        `    <Activity Sport="${sport}">`,
        `      <Id>${escapeXml(startIso)}</Id>`,
        `      <Lap StartTime="${escapeXml(startIso)}">`,
        `        <TotalTimeSeconds>${seconds}</TotalTimeSeconds>`,
        `        <DistanceMeters>0</DistanceMeters>`,
        `        <Calories>${kcal}</Calories>`,
        `        <Intensity>Active</Intensity>`,
        `        <TriggerMethod>Manual</TriggerMethod>`,
        `      </Lap>`,
        `      <Notes>${escapeXml(notesBody)}</Notes>`,
        `      <Creator xsi:type="Device_t">`,
        `        <Name>Cadence Planner</Name>`,
        `      </Creator>`,
        `    </Activity>`,
      ].join('\n');
    })
    .join('\n');

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`,
    `  <Activities>`,
    activityBlocks,
    `  </Activities>`,
    `</TrainingCenterDatabase>`,
  ].join('\n');
}

export function buildWorkoutExportFilename(
  label: string,
  dateIso: string,
  extension: 'tcx' | 'json',
): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return `cadence-${slug || 'workout'}-${dateIso}.${extension}`;
}
