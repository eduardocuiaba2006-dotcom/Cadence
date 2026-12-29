import type { AppLanguage, WeightUnit, WorkoutExercise } from '../types';

export interface AiWorkoutRequest {
  prompt: string;
  durationMin: number;
  equipment: string;
  intensity: string;
  weightUnit: WeightUnit;
  language: AppLanguage;
  recentWorkoutTitles?: string[];
}

export interface GeneratedAiWorkout {
  title: string;
  durationMin: number;
  caloriesBurned: number;
  warmupCue: string;
  notes: string;
  exercises: WorkoutExercise[];
}

function resolveApiUrl(path: string): string {
  const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  return configuredBase ? `${configuredBase}${path}` : path;
}

export async function generateCustomWorkout(
  request: AiWorkoutRequest,
): Promise<GeneratedAiWorkout> {
  const response = await fetch(resolveApiUrl('/api/workouts/generate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    workout?: GeneratedAiWorkout;
    error?: string;
  };

  if (!response.ok || !payload.workout) {
    throw new Error(
      payload.error ||
        (request.language === 'pt-BR'
          ? 'Não foi possível gerar o treino personalizado agora. Tente novamente.'
          : 'Unable to generate custom workout right now. Please try again.'),
    );
  }

  return payload.workout;
}
