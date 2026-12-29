import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Code2,
  Copy,
  Download,
  Droplets,
  Dumbbell,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  UploadCloud,
  Utensils,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  type HealthSnapshot,
  type MealEntry,
  type MealType,
  type UserPreferences,
  type WorkoutExercise,
  type WorkoutSession,
} from '../types';
import { generateCustomWorkout, type GeneratedAiWorkout } from '../services/aiWorkout';
import {
  buildHealthConnectBundle,
  buildWorkoutExportFilename,
  buildWorkoutsTcxXml,
  inferHealthConnectExerciseType,
} from '../utils/healthConnectExporter';
import {
  calculateDailyMacros,
  calculateExerciseVolume,
  calculateMacroProgress,
  calculateWorkoutVolume,
  estimateOneRepMax,
  extractPersonalRecords,
  formatTimerClock,
} from '../utils/plannerMath';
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
  type SessionTimer,
} from '../utils/workoutDraft';
import { deliverFile, type ExportOutcome } from '../services/fileExport';
import { useDateFollowingToday } from '../hooks/useToday';
import { useLanguage } from '../i18n/LanguageContext';

interface FitnessNutritionViewProps {
  todayIso: string;
  preferences: UserPreferences;
  workouts: WorkoutSession[];
  healthSnapshots: HealthSnapshot[];
  meals: MealEntry[];
  onCreateWorkout: (input: Omit<WorkoutSession, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onSaveHealthSnapshot: (input: Omit<HealthSnapshot, 'id' | 'ownerId'>) => Promise<void>;
  onCreateMeal: (input: Omit<MealEntry, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onDeleteMeal: (mealId: string) => Promise<void>;
}

type FitnessTab = 'workouts' | 'health_sync' | 'nutrition';

const SYNC_LOG_STORAGE_KEY = 'cadence_google_health_synced_v1';

const EQUIPMENT_OPTIONS = ['Full Gym', 'Dumbbells Only', 'Home / Bodyweight', 'Kettlebells & Bands'] as const;
const INTENSITY_OPTIONS = ['Recovery', 'Moderate', 'High'] as const;
const SPLIT_KEYS = ['Push', 'Pull', 'Legs'] as const;

function readSyncedMap(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(SYNC_LOG_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeSyncedMap(next: Record<string, string>): void {
  try {
    window.localStorage.setItem(SYNC_LOG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore local storage errors
  }
}

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export const FitnessNutritionView: React.FC<FitnessNutritionViewProps> = ({
  todayIso,
  preferences,
  workouts,
  healthSnapshots,
  meals,
  onCreateWorkout,
  onDeleteWorkout,
  onSaveHealthSnapshot,
  onCreateMeal,
  onDeleteMeal,
}) => {
  const { t, language, locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<FitnessTab>('workouts');
  const unit = preferences.weightUnit;

  // This screen unmounts when the user opens another section (and Android may kill the app),
  // so the workout in progress lives in device storage and is restored here.
  const [restoredDraft] = useState(() => loadWorkoutDraft(window.localStorage));

  // Live Workout & Rest Timer State
  const [sessionTimer, setSessionTimer] = useState<SessionTimer>(
    restoredDraft?.timer ?? STOPPED_TIMER,
  );
  const [restEndsAtMs, setRestEndsAtMs] = useState<number | null>(
    restoredDraft?.restEndsAtMs ?? null,
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const sessionRunning = sessionTimer.startedAtMs !== null;
  const sessionSeconds = elapsedSeconds(sessionTimer, nowMs);
  const restSeconds = remainingSeconds(restEndsAtMs, nowMs);

  useEffect(() => {
    if (!sessionRunning && restEndsAtMs === null) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setRestEndsAtMs((endsAt) => (endsAt !== null && endsAt <= now ? null : endsAt));
    }, 500);
    return () => window.clearInterval(id);
  }, [sessionRunning, restEndsAtMs]);

  const handleToggleSessionTimer = () => {
    const now = Date.now();
    setNowMs(now);
    setSessionTimer((timer) =>
      timer.startedAtMs === null ? startTimer(timer, now) : pauseTimer(timer, now),
    );
  };

  const handleStartRest = (seconds: number) => {
    const now = Date.now();
    setNowMs(now);
    setRestEndsAtMs(now + seconds * 1000);
  };

  // Workout Composer State
  const [workoutTitle, setWorkoutTitle] = useState(restoredDraft?.title ?? '');
  const [workoutDate, setWorkoutDate] = useDateFollowingToday(todayIso, restoredDraft?.date);
  const [workoutDuration, setWorkoutDuration] = useState(restoredDraft?.durationMin ?? 45);
  const [workoutCalories, setWorkoutCalories] = useState(restoredDraft?.calories ?? 320);
  const [workoutNotes, setWorkoutNotes] = useState(restoredDraft?.notes ?? '');
  const [draftExercises, setDraftExercises] = useState<WorkoutExercise[]>(
    restoredDraft?.exercises ?? [],
  );
  const [exName, setExName] = useState('');
  const [exMuscle, setExMuscle] = useState(t.fitness.defaultMuscle);
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState(8);
  const [exWeight, setExWeight] = useState(60);
  const [workoutError, setWorkoutError] = useState<string | null>(null);
  const [savingWorkout, setSavingWorkout] = useState(false);

  useEffect(() => {
    setExMuscle((prev) =>
      prev === 'Chest' || prev === 'Peito' ? t.fitness.defaultMuscle : prev,
    );
  }, [t.fitness.defaultMuscle]);

  useEffect(() => {
    const draft = {
      title: workoutTitle,
      date: workoutDate,
      durationMin: workoutDuration,
      calories: workoutCalories,
      notes: workoutNotes,
      exercises: draftExercises,
      timer: sessionTimer,
      restEndsAtMs,
    };
    if (isBlankDraft(draft)) {
      clearWorkoutDraft(window.localStorage);
      return;
    }
    try {
      saveWorkoutDraft(window.localStorage, draft);
    } catch {
      // The draft is still on screen; saving the finished workout reports a full device.
    }
  }, [
    workoutTitle,
    workoutDate,
    workoutDuration,
    workoutCalories,
    workoutNotes,
    draftExercises,
    sessionTimer,
    restEndsAtMs,
  ]);

  // AI Custom Workout Coach State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDuration, setAiDuration] = useState(45);
  const [aiEquipment, setAiEquipment] = useState('Full Gym');
  const [aiIntensity, setAiIntensity] = useState('Moderate');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<GeneratedAiWorkout | null>(null);
  const [savingAiWorkout, setSavingAiWorkout] = useState(false);

  // Outbound Google Health / Health Connect Sync State
  const [syncedWorkoutsMap, setSyncedWorkoutsMap] = useState<Record<string, string>>(() =>
    readSyncedMap(),
  );
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewWorkoutId, setPreviewWorkoutId] = useState<string | null>(null);

  const todaySnapshot = useMemo(
    () => healthSnapshots.find((s) => s.date === todayIso) || null,
    [healthSnapshots, todayIso],
  );

  const [vitalsDate, setVitalsDate] = useDateFollowingToday(todayIso);
  const [stepsInput, setStepsInput] = useState(todaySnapshot?.steps ?? 0);
  const [activeCalInput, setActiveCalInput] = useState(todaySnapshot?.activeCalories ?? 0);
  const [sleepInput, setSleepInput] = useState(todaySnapshot?.sleepHours ?? 0);
  const [hrInput, setHrInput] = useState(todaySnapshot?.restingHr ?? 0);
  const [savingVitals, setSavingVitals] = useState(false);

  useEffect(() => {
    const snap = healthSnapshots.find((s) => s.date === vitalsDate);
    setStepsInput(snap?.steps ?? 0);
    setActiveCalInput(snap?.activeCalories ?? 0);
    setSleepInput(snap?.sleepHours ?? 0);
    setHrInput(snap?.restingHr ?? 0);
  }, [vitalsDate, healthSnapshots]);

  // Nutrition State
  const [nutritionDate, setNutritionDate] = useDateFollowingToday(todayIso);
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealType>('Lunch');
  const [mealCalories, setMealCalories] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [mealCarbs, setMealCarbs] = useState('');
  const [mealFat, setMealFat] = useState('');
  const [mealError, setMealError] = useState<string | null>(null);
  const [savingMeal, setSavingMeal] = useState(false);

  const personalRecords = useMemo(() => extractPersonalRecords(workouts).slice(0, 6), [workouts]);
  const draftVolume = useMemo(() => calculateWorkoutVolume(draftExercises), [draftExercises]);

  const dailyMacros = useMemo(
    () => calculateDailyMacros(meals, nutritionDate),
    [meals, nutritionDate],
  );
  const nutritionMeals = useMemo(
    () => meals.filter((m) => m.date === nutritionDate),
    [meals, nutritionDate],
  );
  const nutritionSnapshot = useMemo(
    () => healthSnapshots.find((s) => s.date === nutritionDate) || null,
    [healthSnapshots, nutritionDate],
  );

  const handleAddExerciseToDraft = () => {
    if (!exName.trim()) {
      setWorkoutError(t.fitness.errExerciseNameRequired);
      return;
    }
    setWorkoutError(null);
    setDraftExercises((prev) => [
      ...prev,
      {
        name: exName.trim(),
        muscleGroup: exMuscle,
        sets: Math.max(1, Number(exSets) || 1),
        reps: Math.max(1, Number(exReps) || 1),
        weight: Math.max(0, Number(exWeight) || 0),
      },
    ]);
    setExName('');
  };

  const handleApplyTemplate = (key: (typeof SPLIT_KEYS)[number]) => {
    const tpl = t.fitness.routineTemplates[key];
    if (!tpl) return;
    setWorkoutTitle(tpl.title);
    setDraftExercises(tpl.exercises.map((e) => ({ ...e })));
    setWorkoutError(null);
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutTitle.trim()) {
      setWorkoutError(t.fitness.errWorkoutTitleRequired);
      return;
    }
    setWorkoutError(null);
    setSavingWorkout(true);
    try {
      const timedSeconds = elapsedSeconds(sessionTimer, Date.now());
      const computedDuration =
        timedSeconds >= 60 ? Math.round(timedSeconds / 60) : workoutDuration;
      await onCreateWorkout({
        title: workoutTitle.trim(),
        date: workoutDate,
        durationMin: computedDuration,
        caloriesBurned: workoutCalories,
        source: 'manual',
        notes: workoutNotes.trim(),
        exercises: draftExercises,
      });
      setWorkoutTitle('');
      setWorkoutNotes('');
      setDraftExercises([]);
      setSessionTimer(STOPPED_TIMER);
      setRestEndsAtMs(null);
    } finally {
      setSavingWorkout(false);
    }
  };

  const handleGenerateAiWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiPrompt.trim().length < 3) {
      setAiError(t.fitness.aiPromptTooShort);
      return;
    }
    setAiError(null);
    setAiGenerating(true);
    try {
      const generated = await generateCustomWorkout({
        prompt: aiPrompt.trim(),
        durationMin: aiDuration,
        equipment: aiEquipment,
        intensity: aiIntensity,
        weightUnit: unit,
        language,
        recentWorkoutTitles: workouts.slice(0, 5).map((w) => w.title),
      });
      setAiResult(generated);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : t.fitness.aiGenerateError);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleLoadAiIntoComposer = () => {
    if (!aiResult) return;
    setWorkoutTitle(aiResult.title);
    setWorkoutDuration(aiResult.durationMin);
    setWorkoutCalories(aiResult.caloriesBurned);
    const combinedNotes = [
      aiResult.warmupCue ? `${t.fitness.warmupPrefix} ${aiResult.warmupCue}` : '',
      aiResult.notes,
    ]
      .filter(Boolean)
      .join(' · ');
    setWorkoutNotes(combinedNotes.slice(0, FIELD_LIMITS.workoutNotes));
    setDraftExercises(aiResult.exercises.map((ex) => ({ ...ex })));
    setWorkoutError(null);
  };

  const handleSaveAiWorkoutDirectly = async () => {
    if (!aiResult) return;
    setSavingAiWorkout(true);
    setAiError(null);
    try {
      const combinedNotes = [
        aiResult.warmupCue ? `${t.fitness.warmupPrefix} ${aiResult.warmupCue}` : '',
        aiResult.notes,
      ]
        .filter(Boolean)
        .join(' · ');
      await onCreateWorkout({
        title: aiResult.title,
        date: todayIso,
        durationMin: aiResult.durationMin,
        caloriesBurned: aiResult.caloriesBurned,
        source: 'manual',
        notes: combinedNotes.slice(0, FIELD_LIMITS.workoutNotes),
        exercises: aiResult.exercises,
      });
      setSyncNotice(t.fitness.savedReadyToSyncNotice(aiResult.title));
      setAiResult(null);
      setAiPrompt('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : t.fitness.aiSaveError);
    } finally {
      setSavingAiWorkout(false);
    }
  };

  const markWorkoutsSynced = (ids: string[]) => {
    const next = { ...syncedWorkoutsMap };
    for (const id of ids) {
      next[id] = todayIso;
    }
    setSyncedWorkoutsMap(next);
    writeSyncedMap(next);
  };

  /** Exports a file and marks the workouts as synced only when it really left the app. */
  const exportWorkoutsFile = async (
    targetWorkouts: WorkoutSession[],
    file: { content: string; filename: string; mimeType: string },
    successNotice: string,
  ) => {
    let outcome: ExportOutcome;
    try {
      outcome = await deliverFile({ ...file, title: targetWorkouts[0].title });
    } catch (err) {
      console.error('Workout export failed:', err);
      setSyncNotice(t.fitness.exportFailedNotice);
      return;
    }
    if (outcome === 'cancelled') {
      setSyncNotice(t.fitness.exportCancelledNotice);
      return;
    }
    markWorkoutsSynced(targetWorkouts.map((w) => w.id));
    setSyncNotice(successNotice);
  };

  const handleExportTcx = async (targetWorkouts: WorkoutSession[], label: string) => {
    if (targetWorkouts.length === 0) return;
    const xml = buildWorkoutsTcxXml(targetWorkouts, unit);
    const filename = buildWorkoutExportFilename(label, todayIso, 'tcx');
    await exportWorkoutsFile(
      targetWorkouts,
      { content: xml, filename, mimeType: 'application/vnd.garmin.tcx+xml' },
      t.fitness.exportedTcxNotice(targetWorkouts.length, filename),
    );
  };

  const handleExportHealthConnectJson = async (targetWorkouts: WorkoutSession[], label: string) => {
    if (targetWorkouts.length === 0) return;
    const bundle = buildHealthConnectBundle(targetWorkouts, unit);
    const filename = buildWorkoutExportFilename(label, todayIso, 'json');
    await exportWorkoutsFile(
      targetWorkouts,
      { content: JSON.stringify(bundle, null, 2), filename, mimeType: 'application/json' },
      t.fitness.exportedJsonNotice(targetWorkouts.length, filename),
    );
  };

  const handleShareWorkoutToHealthApp = async (workout: WorkoutSession) => {
    const xml = buildWorkoutsTcxXml([workout], unit);
    const filename = buildWorkoutExportFilename(workout.title, workout.date, 'tcx');
    const file = new File([xml], filename, { type: 'application/xml' });

    if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: workout.title,
          text: t.fitness.shareWorkoutText(workout.title, workout.durationMin),
          files: [file],
        });
        markWorkoutsSynced([workout.id]);
        setSyncNotice(t.fitness.sharedToDeviceNotice(workout.title));
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleExportTcx([workout], workout.title);
  };

  const handleCopyHealthJson = async (workout: WorkoutSession) => {
    const bundle = buildHealthConnectBundle([workout], unit);
    try {
      await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
      setCopiedId(workout.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === workout.id ? null : prev)), 2000);
    } catch {
      setSyncNotice(t.fitness.clipboardUnavailableNotice);
    }
  };

  const unsyncedWorkouts = useMemo(
    () => workouts.filter((w) => !syncedWorkoutsMap[w.id]),
    [workouts, syncedWorkoutsMap],
  );

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVitals(true);
    try {
      const existing = healthSnapshots.find((s) => s.date === vitalsDate);
      await onSaveHealthSnapshot({
        date: vitalsDate,
        steps: stepsInput,
        activeCalories: activeCalInput,
        sleepHours: sleepInput,
        restingHr: hrInput,
        waterMl: existing?.waterMl ?? 0,
        source: existing?.source ?? 'manual',
      });
    } finally {
      setSavingVitals(false);
    }
  };

  const handleAdjustWater = async (deltaMl: number) => {
    const current = nutritionSnapshot;
    const nextWater = Math.max(0, Math.min(20000, (current?.waterMl ?? 0) + deltaMl));
    await onSaveHealthSnapshot({
      date: nutritionDate,
      steps: current?.steps ?? 0,
      activeCalories: current?.activeCalories ?? 0,
      sleepHours: current?.sleepHours ?? 0,
      restingHr: current?.restingHr ?? 0,
      waterMl: nextWater,
      source: current?.source ?? 'manual',
    });
  };

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) {
      setMealError(t.fitness.errMealNameRequired);
      return;
    }
    setMealError(null);
    setSavingMeal(true);
    try {
      await onCreateMeal({
        name: mealName.trim(),
        date: nutritionDate,
        mealType,
        calories: Number(mealCalories) || 0,
        protein: Number(mealProtein) || 0,
        carbs: Number(mealCarbs) || 0,
        fat: Number(mealFat) || 0,
      });
      setMealName('');
      setMealCalories('');
      setMealProtein('');
      setMealCarbs('');
      setMealFat('');
    } finally {
      setSavingMeal(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.fitness.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.fitness.subtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.fitness.tabsAria}
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start shrink-0 max-w-full overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'workouts'}
            onClick={() => setActiveTab('workouts')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'workouts'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.fitness.tabWorkouts}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'health_sync'}
            onClick={() => setActiveTab('health_sync')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'health_sync'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.fitness.tabHealthSync}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nutrition'}
            onClick={() => setActiveTab('nutrition')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'nutrition'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.fitness.tabNutrition}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: WORKOUTS & TIMER */}
      {activeTab === 'workouts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Live Session & Rest Timer Bar */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.fitness.activeSessionTimer}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
                    {formatTimerClock(sessionSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSessionTimer}
                    aria-label={sessionRunning ? t.fitness.pauseTimerAria : t.fitness.startTimerAria}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap"
                  >
                    {sessionRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.fitness.pause}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.fitness.start}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionTimer(STOPPED_TIMER)}
                    aria-label={t.fitness.resetTimerAria}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.fitness.restCountdown}{' '}
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {restSeconds > 0 ? formatTimerClock(restSeconds) : t.fitness.ready}
                  </span>
                </p>
                <div className="flex items-center sm:justify-end gap-1.5 mt-1.5">
                  {[60, 90, 120].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleStartRest(sec)}
                      className="px-2.5 py-1 text-xs font-mono-num rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)] transition-colors"
                    >
                      {sec}s
                    </button>
                  ))}
                  {restSeconds > 0 && (
                    <button
                      type="button"
                      onClick={() => setRestEndsAtMs(null)}
                      className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {t.fitness.clear}
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* AI Custom Workout Builder */}
            <section
              aria-label={t.fitness.aiBuilderAria}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {t.fitness.aiBuilderTitle}
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.fitness.aiBuilderHint}
                </span>
              </div>

              <form onSubmit={handleGenerateAiWorkout} className="space-y-3">
                <div>
                  <label
                    htmlFor="ai-workout-prompt"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    {t.fitness.aiPromptLabel}
                  </label>
                  <textarea
                    id="ai-workout-prompt"
                    rows={2}
                    maxLength={500}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={t.fitness.aiPromptPlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--accent-500)] resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {t.fitness.aiQuickPrompts.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setAiPrompt(suggestion)}
                      className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-[var(--accent-500)] hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="ai-duration"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.fitness.durationLabel}
                    </label>
                    <select
                      id="ai-duration"
                      value={aiDuration}
                      onChange={(e) => setAiDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {[20, 30, 45, 60, 75, 90].map((m) => (
                        <option key={m} value={m}>
                          {m} min
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="ai-equipment"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.fitness.equipmentLabel}
                    </label>
                    <select
                      id="ai-equipment"
                      value={aiEquipment}
                      onChange={(e) => setAiEquipment(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {EQUIPMENT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {t.fitness.equipmentOptions[opt]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="ai-intensity"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.fitness.intensityLabel}
                    </label>
                    <select
                      id="ai-intensity"
                      value={aiIntensity}
                      onChange={(e) => setAiIntensity(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {INTENSITY_OPTIONS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {t.fitness.intensityOptions[lvl]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.fitness.aiFooterHint}
                  </p>
                  <button
                    type="submit"
                    disabled={aiGenerating}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
                  >
                    {aiGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{t.fitness.buildingWorkout}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                        <span>{t.fitness.generateWorkout}</span>
                      </>
                    )}
                  </button>
                </div>

                {aiError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {aiError}
                  </p>
                )}
              </form>

              {aiResult && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {aiResult.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                        {aiResult.durationMin} min · ~{aiResult.caloriesBurned} kcal ·{' '}
                        {t.fitness.exercisesCount(aiResult.exercises.length)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleLoadAiIntoComposer}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)] transition-colors whitespace-nowrap"
                      >
                        {t.fitness.loadIntoSession}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAiWorkoutDirectly}
                        disabled={savingAiWorkout}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        {savingAiWorkout ? t.common.saving : t.fitness.saveWorkout}
                      </button>
                    </div>
                  </div>

                  {aiResult.warmupCue && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {t.fitness.warmupPrefix}
                      </span>{' '}
                      {aiResult.warmupCue}
                    </p>
                  )}

                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
                    {aiResult.exercises.map((ex, idx) => (
                      <li
                        key={`${ex.name}-${idx}`}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {ex.name}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 ml-2">
                            {ex.muscleGroup}
                          </span>
                        </div>
                        <span className="font-mono-num text-slate-700 dark:text-slate-300 shrink-0">
                          {ex.sets}×{ex.reps}
                          {ex.weight > 0 ? ` @ ${ex.weight}${unit}` : ` ${t.fitness.bodyweightShort}`}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {aiResult.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {aiResult.notes}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Workout Session Composer */}
            <form
              onSubmit={handleSaveWorkout}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t.fitness.logSessionTitle}
                </h2>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{t.fitness.loadSplitLabel}</span>
                  {SPLIT_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleApplyTemplate(key)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)] transition-colors whitespace-nowrap"
                    >
                      {t.fitness.splitLabels[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6">
                  <label htmlFor="workout-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.sessionTitleLabel}
                  </label>
                  <input
                    id="workout-title"
                    type="text"
                    maxLength={FIELD_LIMITS.workoutTitle}
                    value={workoutTitle}
                    onChange={(e) => setWorkoutTitle(e.target.value)}
                    placeholder={t.fitness.sessionTitlePlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="workout-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.date}
                  </label>
                  <input
                    id="workout-date"
                    type="date"
                    value={workoutDate}
                    onChange={(e) => setWorkoutDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="workout-duration" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.durationMinLabel}
                  </label>
                  <input
                    id="workout-duration"
                    type="number"
                    min={0}
                    max={1440}
                    value={workoutDuration}
                    onChange={(e) => setWorkoutDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Add Exercise Row */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.fitness.addExerciseSetsLabel}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                  <div className="col-span-2 sm:col-span-4">
                    <label htmlFor="ex-name" className="block text-[11px] text-slate-500 mb-1">
                      {t.fitness.exerciseLabel}
                    </label>
                    <input
                      id="ex-name"
                      type="text"
                      value={exName}
                      onChange={(e) => setExName(e.target.value)}
                      placeholder={t.fitness.exercisePlaceholder}
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ex-muscle" className="block text-[11px] text-slate-500 mb-1">
                      {t.fitness.muscleLabel}
                    </label>
                    <input
                      id="ex-muscle"
                      type="text"
                      value={exMuscle}
                      onChange={(e) => setExMuscle(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ex-sets" className="block text-[11px] text-slate-500 mb-1">
                      {t.fitness.setsLabel}
                    </label>
                    <input
                      id="ex-sets"
                      type="number"
                      min={1}
                      max={30}
                      value={exSets}
                      onChange={(e) => setExSets(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ex-reps" className="block text-[11px] text-slate-500 mb-1">
                      {t.fitness.repsLabel}
                    </label>
                    <input
                      id="ex-reps"
                      type="number"
                      min={1}
                      max={200}
                      value={exReps}
                      onChange={(e) => setExReps(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="ex-weight" className="block text-[11px] text-slate-500 mb-1">
                      {t.fitness.loadLabel(unit)}
                    </label>
                    <input
                      id="ex-weight"
                      type="number"
                      min={0}
                      step="0.5"
                      value={exWeight}
                      onChange={(e) => setExWeight(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleAddExerciseToDraft}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.fitness.addExerciseBtn}</span>
                  </button>
                  {draftExercises.length > 0 && (
                    <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {t.fitness.sessionVolume(draftVolume.toLocaleString(locale), unit)}
                    </span>
                  )}
                </div>

                {draftExercises.length > 0 && (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2">
                    {draftExercises.map((ex, idx) => (
                      <li key={`${ex.name}-${idx}`} className="py-2 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {ex.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 ml-2 font-mono-num">
                            {ex.sets}×{ex.reps} @ {ex.weight}
                            {unit} · {t.fitness.exerciseRowVol(calculateExerciseVolume(ex).toLocaleString(locale), unit)}
                            {ex.weight > 0
                              ? ` · ${t.fitness.exerciseRow1rm(estimateOneRepMax(ex.weight, ex.reps), unit)}`
                              : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftExercises((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={t.fitness.removeExerciseAria(ex.name)}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label htmlFor="workout-kcal" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.estCaloriesLabel}
                  </label>
                  <input
                    id="workout-kcal"
                    type="number"
                    min={0}
                    max={10000}
                    value={workoutCalories}
                    onChange={(e) => setWorkoutCalories(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="workout-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.sessionNotesLabel}
                  </label>
                  <input
                    id="workout-notes"
                    type="text"
                    maxLength={FIELD_LIMITS.workoutNotes}
                    value={workoutNotes}
                    onChange={(e) => setWorkoutNotes(e.target.value)}
                    placeholder={t.fitness.sessionNotesPlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingWorkout}
                    className="w-full px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
                  >
                    {savingWorkout ? t.common.saving : t.fitness.saveWorkout}
                  </button>
                </div>
              </div>

              {workoutError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {workoutError}
                </p>
              )}
            </form>
          </div>

          {/* Right Column: PRs + Workout History */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
                {t.fitness.personalRecordsTitle}
              </h2>
              {personalRecords.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-5">
                  {t.fitness.personalRecordsEmpty}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                  {personalRecords.map((pr) => (
                    <li key={pr.exerciseName} className="py-2.5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {pr.exerciseName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                          {t.fitness.bestSetPrefix} {pr.bestWeight}
                          {unit} × {pr.bestReps} · {pr.date}
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-semibold text-[var(--accent-text)] shrink-0">
                        {pr.estimated1RM} {unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t.fitness.recentSessionsTitle(workouts.length)}
                </h2>
                {workouts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('health_sync')}
                    className="text-xs font-medium text-[var(--accent-link)] hover:underline whitespace-nowrap"
                  >
                    {t.fitness.syncToGoogleHealthLink}
                  </button>
                )}
              </div>
              {workouts.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-5">
                  {t.fitness.recentSessionsEmpty}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                  {workouts.slice(0, 10).map((w) => {
                    const syncedDate = syncedWorkoutsMap[w.id];
                    return (
                      <li key={w.id} className="py-3 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {w.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                              {w.date} · {w.durationMin} min · {w.caloriesBurned} kcal
                              {syncedDate ? ` · ${t.fitness.syncedBadge}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleShareWorkoutToHealthApp(w)}
                              aria-label={t.fitness.syncWorkoutAria(w.title)}
                              title={t.fitness.syncWorkoutTitle}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[var(--accent-link)] transition-colors"
                            >
                              <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteWorkout(w.id)}
                              aria-label={t.fitness.deleteWorkoutAria(w.title)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        {w.exercises.length > 0 && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                            {t.fitness.sessionExerciseSummary(
                              w.exercises.length,
                              calculateWorkoutVolume(w.exercises).toLocaleString(locale),
                              unit,
                            )}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: OUTBOUND SYNC TO GOOGLE HEALTH / HEALTH CONNECT */}
      {activeTab === 'health_sync' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="space-y-1.5 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t.fitness.healthSyncHeading}
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.fitness.healthSyncIntro1}
                <strong>{t.fitness.healthSyncIntroTcx}</strong>
                {t.fitness.healthSyncIntro2}
                <strong>{t.fitness.healthSyncIntroJson}</strong>
                {t.fitness.healthSyncIntro3}
              </p>
            </div>

            {/* Batch Outbound Sync Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {unsyncedWorkouts.length === 0
                    ? workouts.length === 0
                      ? t.fitness.noWorkoutsReady
                      : t.fitness.allWorkoutsExported
                    : t.fitness.workoutsReadyToSync(unsyncedWorkouts.length)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                  {t.fitness.syncedSummary(workouts.length - unsyncedWorkouts.length, workouts.length)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={workouts.length === 0}
                  onClick={() =>
                    handleExportTcx(
                      unsyncedWorkouts.length > 0 ? unsyncedWorkouts : workouts,
                      unsyncedWorkouts.length > 0 ? 'unsynced-workouts' : 'all-workouts',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {unsyncedWorkouts.length > 0
                      ? t.fitness.syncUnsyncedBtn(unsyncedWorkouts.length)
                      : t.fitness.exportAllTcxBtn}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={workouts.length === 0}
                  onClick={() =>
                    handleExportHealthConnectJson(
                      unsyncedWorkouts.length > 0 ? unsyncedWorkouts : workouts,
                      unsyncedWorkouts.length > 0 ? 'health-connect-unsynced' : 'health-connect-all',
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fitness.healthConnectJsonBtn}</span>
                </button>
              </div>
            </div>

            {syncNotice && (
              <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {syncNotice}
              </p>
            )}

            {/* Per-Workout Outbound Queue */}
            {workouts.length === 0 ? (
              <div className="py-8 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.fitness.healthSyncEmptyDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('workouts')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fitness.buildWorkoutBtn}</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {workouts.map((w) => {
                  const syncedDate = syncedWorkoutsMap[w.id];
                  const rawHcType = inferHealthConnectExerciseType(w);
                  const hcTypeLabel =
                    t.fitness.exerciseTypeLabels[rawHcType] ??
                    rawHcType.replace('EXERCISE_TYPE_', '').replace(/_/g, ' ').toLowerCase();
                  const isPreviewOpen = previewWorkoutId === w.id;

                  return (
                    <li key={w.id} className="py-3.5 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {w.title}
                            </p>
                            {syncedDate && (
                              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                                {t.fitness.exportedOn(syncedDate)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                            {w.date} · {w.durationMin} min · {w.caloriesBurned} kcal · {hcTypeLabel}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleShareWorkoutToHealthApp(w)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent-soft)] text-[var(--accent-link)] hover:opacity-90 transition-opacity whitespace-nowrap"
                          >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.fitness.syncTcxBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportHealthConnectJson([w], w.title)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.fitness.jsonBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyHealthJson(w)}
                            aria-label={t.fitness.copyJsonAria(w.title)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                          >
                            {copiedId === w.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewWorkoutId(isPreviewOpen ? null : w.id)
                            }
                            aria-label={t.fitness.previewJsonAria(w.title)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                          >
                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isPreviewOpen && (
                        <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono-num text-slate-700 dark:text-slate-300 overflow-x-auto max-h-56">
                          {JSON.stringify(buildHealthConnectBundle([w], unit), null, 2)}
                        </pre>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {t.fitness.howToSyncTitle}
              </p>
              <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                <li>
                  {t.fitness.howToStep1Prefix}
                  <strong>{t.fitness.howToStep1Bold1}</strong>
                  {t.fitness.howToStep1Mid}
                  <strong>{t.fitness.howToStep1Bold2}</strong>
                  {t.fitness.howToStep1Suffix}
                </li>
                <li>
                  {t.fitness.howToStep2Prefix}
                  <strong>{t.fitness.howToStep2Bold1}</strong>
                  {t.fitness.howToStep2Mid1}
                  <strong>{t.fitness.howToStep2Bold2}</strong>
                  {t.fitness.howToStep2Mid2}
                  <strong>{t.fitness.howToStep2Bold3}</strong>
                  {t.fitness.howToStep2Suffix}
                </li>
                <li>
                  {t.fitness.howToStep3Prefix}
                  <strong>{t.fitness.howToStep3Bold}</strong>
                  {t.fitness.howToStep3Mid}
                  <code className="font-mono-num">ExerciseSession</code>
                  {t.fitness.howToStep3And}
                  <code className="font-mono-num">ActiveCaloriesBurned</code>
                  {t.fitness.howToStep3Suffix}
                </li>
              </ol>
            </div>
          </section>

          {/* Daily Vitals Manual / Synced Editor */}
          <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <Activity className="w-4 h-4 text-[var(--accent-500)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.fitness.dailyVitalsTitle}
              </h2>
            </div>

            <form onSubmit={handleSaveVitals} className="space-y-3">
              <div>
                <label htmlFor="vitals-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.common.date}
                </label>
                <input
                  id="vitals-date"
                  type="date"
                  value={vitalsDate}
                  onChange={(e) => setVitalsDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vitals-steps" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.stepsLabel}
                  </label>
                  <input
                    id="vitals-steps"
                    type="number"
                    min={0}
                    max={200000}
                    value={stepsInput}
                    onChange={(e) => setStepsInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="vitals-kcal" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.activeKcalLabel}
                  </label>
                  <input
                    id="vitals-kcal"
                    type="number"
                    min={0}
                    max={20000}
                    value={activeCalInput}
                    onChange={(e) => setActiveCalInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="vitals-sleep" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.sleepHoursLabel}
                  </label>
                  <input
                    id="vitals-sleep"
                    type="number"
                    min={0}
                    max={24}
                    step="0.1"
                    value={sleepInput}
                    onChange={(e) => setSleepInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="vitals-hr" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.fitness.restingHrLabel}
                  </label>
                  <input
                    id="vitals-hr"
                    type="number"
                    min={0}
                    max={250}
                    value={hrInput}
                    onChange={(e) => setHrInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingVitals}
                className="w-full px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors disabled:opacity-60"
              >
                {savingVitals ? t.common.saving : t.fitness.saveDailyVitalsBtn}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: NUTRITION LOG */}
      {activeTab === 'nutrition' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="nutrition-date" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.fitness.viewingDateLabel}
              </label>
              <input
                id="nutrition-date"
                type="date"
                value={nutritionDate}
                onChange={(e) => setNutritionDate(e.target.value)}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* Water Tracker */}
            <div className="flex items-center gap-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2">
              <Droplets className="w-4 h-4 text-[var(--accent-500)] shrink-0" aria-hidden="true" />
              <span className="text-xs font-mono-num text-slate-700 dark:text-slate-200">
                {(nutritionSnapshot?.waterMl ?? 0).toLocaleString(locale)} /{' '}
                {preferences.waterGoalMl.toLocaleString(locale)} ml
              </span>
              <button
                type="button"
                onClick={() => handleAdjustWater(250)}
                className="px-2 py-0.5 text-xs font-medium rounded bg-[var(--accent-soft)] text-[var(--accent-link)] hover:opacity-85 whitespace-nowrap"
              >
                +250 ml
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWater(-250)}
                className="px-2 py-0.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                -250
              </button>
            </div>
          </div>

          {/* 4-Column Macro Progress Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: t.fitness.calories, val: dailyMacros.calories, goal: preferences.calorieGoal, unit: 'kcal' },
              { label: t.fitness.protein, val: dailyMacros.protein, goal: preferences.proteinGoal, unit: 'g' },
              { label: t.fitness.carbs, val: dailyMacros.carbs, goal: preferences.carbsGoal, unit: 'g' },
              { label: t.fitness.fat, val: dailyMacros.fat, goal: preferences.fatGoal, unit: 'g' },
            ].map((m) => {
              const p = calculateMacroProgress(m.val, m.goal);
              return (
                <div
                  key={m.label}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{m.label}</span>
                    <span className="font-mono-num">
                      {p.isOver
                        ? t.fitness.macroOver(Math.abs(p.remaining), m.unit)
                        : t.fitness.macroLeft(p.remaining, m.unit)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5 font-mono-num">
                    <span className="text-xl font-semibold text-slate-900 dark:text-white">
                      {m.val}
                    </span>
                    <span className="text-xs text-slate-500">
                      / {m.goal} {m.unit}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        p.isOver ? 'bg-amber-500' : 'bg-[var(--accent-500)]'
                      }`}
                      style={{ width: `${p.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Meal Form */}
          <form
            onSubmit={handleAddMeal}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
              <div className="col-span-2 sm:col-span-4">
                <label htmlFor="meal-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.mealOrFoodLabel}
                </label>
                <input
                  id="meal-name"
                  type="text"
                  maxLength={FIELD_LIMITS.mealName}
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder={t.fitness.mealOrFoodPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-2 sm:col-span-2">
                <label htmlFor="meal-type" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.mealLabel}
                </label>
                <select
                  id="meal-type"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {MEAL_TYPES.map((mt) => (
                    <option key={mt} value={mt}>
                      {t.enums.mealType[mt]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="meal-kcal" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.kcalShort}
                </label>
                <input
                  id="meal-kcal"
                  type="number"
                  min={0}
                  value={mealCalories}
                  onChange={(e) => setMealCalories(e.target.value)}
                  placeholder="640"
                  className="w-full px-2.5 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="meal-protein" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.proteinShort}
                </label>
                <input
                  id="meal-protein"
                  type="number"
                  min={0}
                  value={mealProtein}
                  onChange={(e) => setMealProtein(e.target.value)}
                  placeholder="52"
                  className="w-full px-2.5 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="meal-carbs" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.carbsShort}
                </label>
                <input
                  id="meal-carbs"
                  type="number"
                  min={0}
                  value={mealCarbs}
                  onChange={(e) => setMealCarbs(e.target.value)}
                  placeholder="65"
                  className="w-full px-2.5 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="meal-fat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.fitness.fatShort}
                </label>
                <input
                  id="meal-fat"
                  type="number"
                  min={0}
                  value={mealFat}
                  onChange={(e) => setMealFat(e.target.value)}
                  placeholder="16"
                  className="w-full px-2.5 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="col-span-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingMeal}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.fitness.logMealBtn}</span>
                </button>
              </div>
            </div>

            {mealError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {mealError}
              </p>
            )}
          </form>

          {/* Logged Meals Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            {nutritionMeals.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t.fitness.noMealsLogged(nutritionDate)}
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5 font-medium">{t.fitness.colMeal}</th>
                    <th className="py-3 px-3 font-medium">{t.fitness.colType}</th>
                    <th className="py-3 px-3 text-right font-medium">{t.fitness.calories}</th>
                    <th className="py-3 px-3 text-right font-medium">{t.fitness.protein}</th>
                    <th className="py-3 px-3 text-right font-medium">{t.fitness.carbs}</th>
                    <th className="py-3 px-3 text-right font-medium">{t.fitness.fat}</th>
                    <th className="py-3 px-3 w-12">
                      <span className="sr-only">{t.common.actions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {nutritionMeals.map((meal) => (
                    <tr key={meal.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-5 text-sm font-medium text-slate-900 dark:text-slate-100">
                        {meal.name}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">
                        {t.enums.mealType[meal.mealType]}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-sm text-slate-800 dark:text-slate-200">
                        {meal.calories} kcal
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-sm text-slate-600 dark:text-slate-300">
                        {meal.protein}g
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-sm text-slate-600 dark:text-slate-300">
                        {meal.carbs}g
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-sm text-slate-600 dark:text-slate-300">
                        {meal.fat}g
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteMeal(meal.id)}
                          aria-label={t.fitness.deleteMealAria(meal.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
