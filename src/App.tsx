import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { User } from 'firebase/auth';
import {
  Calendar,
  CheckSquare,
  Dumbbell,
  Flame,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  Palette,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppearanceDrawer } from './components/AppearanceDrawer';
import { BackupSection } from './components/BackupSection';
import { CalendarView } from './components/CalendarView';
import { CollegeHubView } from './components/CollegeHubView';
import { DashboardView } from './components/DashboardView';
import { FitnessNutritionView } from './components/FitnessNutritionView';
import { HabitsView } from './components/HabitsView';
import { IdeasStudioView } from './components/IdeasStudioView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemindersSection } from './components/RemindersSection';
import { SignedOutLanding } from './components/SignedOutLanding';
import { TasksView } from './components/TasksView';
import { useAndroidBackButton, useBackHandler } from './hooks/useBackHandler';
import { useTodayIso } from './hooks/useToday';
import { LanguageProvider } from './i18n/LanguageContext';
import { normalizeAppLanguage, TRANSLATIONS } from './i18n/translations';
import { googleSignIn, initAuth, logout } from './services/firebase';
import {
  createAssignment,
  createCalendarEvent,
  createCourse,
  createHabit,
  createIdea,
  createMeal,
  createNote,
  createTask,
  createWorkout,
  deleteAssignment,
  deleteCalendarEvent,
  deleteCourse,
  deleteHabit,
  deleteIdea,
  deleteMeal,
  deleteNote,
  deleteTask,
  deleteWorkout,
  importIntoDevice,
  isLocalSandboxMode,
  loadAllPlannerData,
  savePreferences,
  setLocalDevicePreference,
  toggleIdeaPinned,
  toggleTaskCompleted,
  updateAssignmentStatus,
  updateCalendarEvent,
  updateHabitDates,
  upsertHealthSnapshot,
} from './services/plannerStore';
import { onReminderTapped, remindersSupported, syncReminders } from './services/reminderSync';
import {
  DEFAULT_PREFERENCES,
  type AppLanguage,
  type AssignmentStatus,
  type CalendarEvent,
  type CalendarEventDraft,
  type CollegeAssignment,
  type CollegeCourse,
  type CollegeNote,
  type HabitCategory,
  type HabitItem,
  type HealthSnapshot,
  type IdeaItem,
  type MealEntry,
  type NavSection,
  type PlannerDataBundle,
  type TaskItem,
  type ThemeMode,
  type UserPreferences,
  type WorkoutSession,
} from './types';
import { computeAccentPalette, isValidHexColor } from './utils/plannerMath';
import {
  loadReminderSettings,
  planReminders,
  saveReminderSettings,
  type ReminderSettings,
} from './utils/reminders';
import { StorageWriteError } from './utils/safeStorage';

const THEME_STORAGE_KEY = 'cadence_theme_pref_v1';

interface LocalThemeCache {
  themeMode: ThemeMode;
  accentHex: string;
  language: AppLanguage;
}

function readLocalThemeCache(): LocalThemeCache {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) {
      return {
        themeMode: DEFAULT_PREFERENCES.themeMode,
        accentHex: DEFAULT_PREFERENCES.accentHex,
        language: DEFAULT_PREFERENCES.language,
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalThemeCache>;
    return {
      themeMode:
        parsed.themeMode === 'light' || parsed.themeMode === 'dark' || parsed.themeMode === 'system'
          ? parsed.themeMode
          : DEFAULT_PREFERENCES.themeMode,
      accentHex: isValidHexColor(parsed.accentHex || '')
        ? (parsed.accentHex as string)
        : DEFAULT_PREFERENCES.accentHex,
      language: normalizeAppLanguage(parsed.language),
    };
  } catch {
    return {
      themeMode: DEFAULT_PREFERENCES.themeMode,
      accentHex: DEFAULT_PREFERENCES.accentHex,
      language: DEFAULT_PREFERENCES.language,
    };
  }
}

function writeLocalThemeCache(cache: LocalThemeCache): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage unavailability
  }
}

const NAV_ITEMS: { id: NavSection; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'calendar', icon: Calendar },
  { id: 'tasks', icon: CheckSquare },
  { id: 'habits', icon: Flame },
  { id: 'fitness', icon: Dumbbell },
  { id: 'studio', icon: Palette },
  { id: 'college', icon: GraduationCap },
];

export default function App() {
  const isNativeApp = useMemo(() => Capacitor.isNativePlatform(), []);
  const [localDeviceActive, setLocalDeviceActive] = useState<boolean>(() => isLocalSandboxMode());
  const todayIso = useTodayIso();

  // Auth State
  const [isCheckingAuth, setIsCheckingAuth] = useState(!localDeviceActive);
  const [needsAuth, setNeedsAuth] = useState(!localDeviceActive);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Navigation & Overlays
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Android back button: close the menu, then return to the dashboard, then minimize the app
  useAndroidBackButton();
  useBackHandler(activeSection !== 'dashboard', () => setActiveSection('dashboard'));
  useBackHandler(mobileMenuOpen, () => setMobileMenuOpen(false));

  // Planner Data State
  const initialTheme = useMemo(() => readLocalThemeCache(), []);
  const [preferences, setPreferences] = useState<UserPreferences>({
    ...DEFAULT_PREFERENCES,
    themeMode: initialTheme.themeMode,
    accentHex: initialTheme.accentHex,
    language: initialTheme.language,
  });
  const t = TRANSLATIONS[preferences.language];
  const [dataLoading, setDataLoading] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [reminderSettings, setReminderSettings] = useState(() =>
    loadReminderSettings(window.localStorage),
  );
  const [remindersFailed, setRemindersFailed] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [healthSnapshots, setHealthSnapshots] = useState<HealthSnapshot[]>([]);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [courses, setCourses] = useState<CollegeCourse[]>([]);
  const [assignments, setAssignments] = useState<CollegeAssignment[]>([]);
  const [notes, setNotes] = useState<CollegeNote[]>([]);

  // System dark-mode listener
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDarkResolved =
    preferences.themeMode === 'dark' ||
    (preferences.themeMode === 'system' && systemPrefersDark);

  // Apply Dark Mode, Language & Accent Color CSS Custom Properties
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkResolved);
    root.lang = preferences.language;

    const palette = computeAccentPalette(preferences.accentHex);
    root.style.setProperty('--accent-500', palette.hex500);
    root.style.setProperty('--accent-600', palette.hex600);
    root.style.setProperty('--accent-text', isDarkResolved ? palette.hexTextDark : palette.hex500);
    root.style.setProperty('--accent-link', isDarkResolved ? palette.hexLinkDark : palette.hexLinkLight);
    root.style.setProperty('--accent-soft', isDarkResolved ? palette.softDark : palette.softLight);
    root.style.setProperty('--accent-ring', palette.ring);
    root.style.setProperty('--accent-contrast', palette.contrastText);

    writeLocalThemeCache({
      themeMode: preferences.themeMode,
      accentHex: palette.hex500,
      language: preferences.language,
    });
  }, [isDarkResolved, preferences.themeMode, preferences.accentHex, preferences.language]);

  // Load Planner Data from Firestore (or local device storage)
  const loadWorkspaceData = useCallback(
    async (uid: string, isSandbox: boolean, silent = false) => {
      if (!silent) setDataLoading(true);
      try {
        const bundle = await loadAllPlannerData(uid, isSandbox);
        setPreferences(bundle.preferences);
        setCalendarEvents(bundle.calendarEvents);
        setTasks(bundle.tasks);
        setHabits(bundle.habits);
        setWorkouts(bundle.workouts);
        setHealthSnapshots(bundle.healthSnapshots);
        setMeals(bundle.meals);
        setIdeas(bundle.ideas);
        setCourses(bundle.courses);
        setAssignments(bundle.assignments);
        setNotes(bundle.notes);
        setDataReady(true);
      } finally {
        setDataLoading(false);
      }
    },
    [],
  );

  // Initialize Firebase Auth or Local Device Mode
  useEffect(() => {
    if (localDeviceActive) {
      setIsCheckingAuth(false);
      setNeedsAuth(false);
      void loadWorkspaceData('local_sandbox_user', true);
      return;
    }

    const unsubscribe = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void loadWorkspaceData(signedInUser.uid, false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, [localDeviceActive, loadWorkspaceData]);

  // Keep the phone's scheduled reminders in step with the data. Waits for the data to load,
  // otherwise the empty start state would cancel everything.
  useEffect(() => {
    if (!remindersSupported() || !dataReady) return;
    const timer = window.setTimeout(() => {
      const planned = planReminders({
        now: new Date(),
        settings: reminderSettings,
        events: calendarEvents,
        tasks,
        habits,
        assignments,
        language: preferences.language,
        texts: t.reminders,
      });
      syncReminders(planned, t.reminders.channelName).then(
        () => setRemindersFailed(false),
        (error) => {
          console.error('Reminder sync failed:', error);
          setRemindersFailed(true);
        },
      );
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    dataReady,
    todayIso,
    reminderSettings,
    calendarEvents,
    tasks,
    habits,
    assignments,
    preferences.language,
    t,
  ]);

  useEffect(() => {
    if (!remindersSupported()) return;
    return onReminderTapped((section) => {
      setAppearanceOpen(false);
      setMobileMenuOpen(false);
      setActiveSection(section);
    });
  }, []);

  const handleContinueLocal = () => {
    setLocalDevicePreference(true);
    setLocalDeviceActive(true);
    setAuthNotice(null);
    setNeedsAuth(false);
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    let signedInUser: User | null = null;
    try {
      signedInUser = await googleSignIn();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Login failed:', err);
      setAuthNotice(
        code === 'auth/popup-blocked' ? t.shell.popupBlocked : t.shell.signInFailed,
      );
      setIsLoggingIn(false);
      return;
    }

    if (!signedInUser) {
      setAuthNotice(t.shell.signInCancelled);
      setIsLoggingIn(false);
      return;
    }

    setLocalDevicePreference(false);
    setLocalDeviceActive(false);
    setUser(signedInUser);
    setNeedsAuth(false);
    setAppearanceOpen(false);
    try {
      await loadWorkspaceData(signedInUser.uid, false);
    } catch (err) {
      console.error('Workspace sync error:', err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    setAppearanceOpen(false);
    setLocalDevicePreference(false);
    setLocalDeviceActive(false);
    if (user) {
      await logout();
    }
    setUser(null);
    setCalendarEvents([]);
    setNeedsAuth(true);
  };

  const activeUid = user?.uid || 'local_sandbox_user';
  const useSandbox = !user;

  /**
   * Wraps every change to planner data. If it could not be saved, tells the user, puts the
   * screen back to what is really stored, and rethrows so forms keep what was typed.
   */
  const guarded =
    <Args extends unknown[]>(change: (...args: Args) => Promise<void>) =>
    async (...args: Args): Promise<void> => {
      try {
        await change(...args);
        setSaveNotice(null);
      } catch (error) {
        const message =
          error instanceof StorageWriteError ? t.shell.storageFull : t.shell.saveFailed;
        setSaveNotice(message);
        await loadWorkspaceData(activeUid, useSandbox, true).catch(() => undefined);
        throw new Error(message, { cause: error });
      }
    };

  const handleSavePreferences = guarded(async (next: UserPreferences) => {
    setPreferences(next);
    if (!needsAuth) {
      await savePreferences(activeUid, next, useSandbox);
    }
  });

  const handleChangeReminders = guarded(async (next: ReminderSettings) => {
    saveReminderSettings(window.localStorage, next);
    setReminderSettings(next);
  });

  const handleImportBackup = guarded(async (backup: PlannerDataBundle) => {
    importIntoDevice(backup);
    await loadWorkspaceData(activeUid, true, true);
  });

  const handleQuickToggleTheme = () => {
    const nextMode: ThemeMode = isDarkResolved ? 'light' : 'dark';
    void handleSavePreferences({ ...preferences, themeMode: nextMode });
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    void handleSavePreferences({ ...preferences, language: nextLang });
  };

  // Standalone Calendar Handlers
  const handleCreateCalendarEvent = guarded(async (draft: CalendarEventDraft) => {
    const created = await createCalendarEvent(activeUid, draft, useSandbox);
    setCalendarEvents((prev) => [...prev, created]);
  });

  const handleUpdateCalendarEvent = guarded(async (eventId: string, draft: CalendarEventDraft) => {
    const existing = calendarEvents.find((e) => e.id === eventId);
    const nextEvent: CalendarEvent = {
      id: eventId,
      ownerId: existing?.ownerId || activeUid,
      title: draft.title,
      date: draft.date,
      startTime: draft.startTime,
      endTime: draft.endTime,
      allDay: draft.allDay,
      category: draft.category,
      location: draft.location,
      notes: draft.notes,
      createdAtMs: existing?.createdAtMs || Date.now(),
    };
    const updated = await updateCalendarEvent(activeUid, nextEvent, useSandbox);
    setCalendarEvents((prev) => prev.map((e) => (e.id === eventId ? updated : e)));
  });

  const handleDeleteCalendarEvent = guarded(async (eventId: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== eventId));
    await deleteCalendarEvent(activeUid, eventId, useSandbox);
  });

  // Task Handlers
  const handleCreateTask = guarded(async (input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>) => {
    const created = await createTask(activeUid, input, useSandbox);
    setTasks((prev) => [created, ...prev]);
  });

  const handleToggleTask = guarded(async (taskId: string, completed: boolean) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed } : t)));
    await toggleTaskCompleted(activeUid, taskId, completed, useSandbox);
  });

  const handleDeleteTask = guarded(async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await deleteTask(activeUid, taskId, useSandbox);
  });

  // Habit Handlers
  const handleCreateHabit = guarded(async (input: {
    name: string;
    category: HabitCategory;
    targetDaysPerWeek: number;
  }) => {
    const created = await createHabit(activeUid, input, useSandbox);
    setHabits((prev) => [...prev, created]);
  });

  const handleToggleHabitDate = guarded(async (habit: HabitItem, dateIso: string) => {
    const exists = habit.completedDates.includes(dateIso);
    const nextDates = exists
      ? habit.completedDates.filter((d) => d !== dateIso)
      : [...habit.completedDates, dateIso];
    const saved = await updateHabitDates(activeUid, habit.id, nextDates, useSandbox);
    setHabits((prev) =>
      prev.map((h) => (h.id === habit.id ? { ...h, completedDates: saved } : h)),
    );
  });

  const handleDeleteHabit = guarded(async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    await deleteHabit(activeUid, habitId, useSandbox);
  });

  // Fitness & Nutrition Handlers
  const handleCreateWorkout = guarded(async (
    input: Omit<WorkoutSession, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => {
    const created = await createWorkout(activeUid, input, useSandbox);
    setWorkouts((prev) => [created, ...prev]);
  });

  const handleDeleteWorkout = guarded(async (workoutId: string) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
    await deleteWorkout(activeUid, workoutId, useSandbox);
  });

  const handleSaveHealthSnapshot = guarded(async (input: Omit<HealthSnapshot, 'id' | 'ownerId'>) => {
    const saved = await upsertHealthSnapshot(activeUid, input, useSandbox);
    setHealthSnapshots((prev) => {
      const rest = prev.filter((s) => s.date !== saved.date);
      return [saved, ...rest].sort((a, b) => b.date.localeCompare(a.date));
    });
  });

  const handleCreateMeal = guarded(async (input: Omit<MealEntry, 'id' | 'ownerId' | 'createdAtMs'>) => {
    const created = await createMeal(activeUid, input, useSandbox);
    setMeals((prev) => [created, ...prev]);
  });

  const handleDeleteMeal = guarded(async (mealId: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== mealId));
    await deleteMeal(activeUid, mealId, useSandbox);
  });

  // Ideas Studio Handlers
  const handleCreateIdea = guarded(async (input: Omit<IdeaItem, 'id' | 'ownerId' | 'createdAtMs'>) => {
    const created = await createIdea(activeUid, input, useSandbox);
    setIdeas((prev) => [created, ...prev]);
  });

  const handleToggleIdeaPin = guarded(async (ideaId: string, pinned: boolean) => {
    setIdeas((prev) => prev.map((i) => (i.id === ideaId ? { ...i, pinned } : i)));
    await toggleIdeaPinned(activeUid, ideaId, pinned, useSandbox);
  });

  const handleDeleteIdea = guarded(async (ideaId: string) => {
    setIdeas((prev) => prev.filter((i) => i.id !== ideaId));
    await deleteIdea(activeUid, ideaId, useSandbox);
  });

  // College Hub Handlers
  const handleCreateCourse = guarded(async (
    input: Omit<CollegeCourse, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => {
    const created = await createCourse(activeUid, input, useSandbox);
    setCourses((prev) => [...prev, created].sort((a, b) => a.code.localeCompare(b.code)));
  });

  const handleDeleteCourse = guarded(async (courseId: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    await deleteCourse(activeUid, courseId, useSandbox);
  });

  const handleCreateAssignment = guarded(async (
    input: Omit<CollegeAssignment, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => {
    const created = await createAssignment(activeUid, input, useSandbox);
    setAssignments((prev) => [...prev, created].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
  });

  const handleUpdateAssignmentStatus = guarded(async (assignmentId: string, status: AssignmentStatus) => {
    setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? { ...a, status } : a)));
    await updateAssignmentStatus(activeUid, assignmentId, status, useSandbox);
  });

  const handleDeleteAssignment = guarded(async (assignmentId: string) => {
    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    await deleteAssignment(activeUid, assignmentId, useSandbox);
  });

  const handleCreateNote = guarded(async (input: Omit<CollegeNote, 'id' | 'ownerId' | 'createdAtMs'>) => {
    const created = await createNote(activeUid, input, useSandbox);
    setNotes((prev) => [created, ...prev]);
  });

  const handleDeleteNote = guarded(async (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    await deleteNote(activeUid, noteId, useSandbox);
  });

  // Auth Checking Loading Screen
  if (isCheckingAuth) {
    return (
      <LanguageProvider language={preferences.language} onChangeLanguage={handleChangeLanguage}>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 dark:border-slate-800 border-t-[var(--accent-500)] animate-spin mx-auto" />
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.common.loadingApp}</p>
          </div>
        </div>
      </LanguageProvider>
    );
  }

  // Signed-Out Connect Screen
  if (needsAuth) {
    return (
      <LanguageProvider language={preferences.language} onChangeLanguage={handleChangeLanguage}>
        <SignedOutLanding
          onSignIn={handleLogin}
          onContinueLocal={handleContinueLocal}
          isSigningIn={isLoggingIn}
          notice={authNotice}
          themeMode={preferences.themeMode}
          isDarkResolved={isDarkResolved}
          accentHex={preferences.accentHex}
          onToggleTheme={handleQuickToggleTheme}
          onSelectAccent={(hex) => void handleSavePreferences({ ...preferences, accentHex: hex })}
        />
        <OfflineIndicator />
      </LanguageProvider>
    );
  }

  const todaySnapshot = healthSnapshots.find((s) => s.date === todayIso) || null;
  const userName = user?.displayName || t.common.plannerUser;
  const userEmail = user?.email || t.common.deviceStorageSession;
  const activeNavLabel = t.nav[activeSection];

  const handleSelectNav = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const toggleLanguageQuick = () => {
    handleChangeLanguage(preferences.language === 'pt-BR' ? 'en' : 'pt-BR');
  };

  return (
    <LanguageProvider language={preferences.language} onChangeLanguage={handleChangeLanguage}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200">
        {/* Mobile Header (<= 56px height, well under 15% mobile sticky cap) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? t.shell.closeMenu : t.shell.openMenu}
            aria-expanded={mobileMenuOpen}
            className="p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
            Cadence
          </span>

          <div className="flex items-center gap-1 -mr-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={toggleLanguageQuick}
              aria-label={t.common.switchLanguageAria}
              className="px-2 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {preferences.language === 'pt-BR' ? 'PT' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setAppearanceOpen(true)}
              aria-label={t.shell.openAppearance}
              className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="lg:hidden fixed inset-0 top-14 z-40 bg-slate-950/45 flex"
            >
              <nav
                aria-label={t.shell.mobileNav}
                className="w-64 max-w-[80vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.nav[item.id]}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <button
                    type="button"
                    onClick={toggleLanguageQuick}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Globe className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {preferences.language === 'pt-BR'
                        ? t.common.portugueseBr
                        : t.common.english}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickToggleTheme}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {isDarkResolved ? (
                      <Sun className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Moon className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{isDarkResolved ? t.common.lightMode : t.common.amoledDarkMode}</span>
                  </button>
                </div>
              </nav>
              <button
                type="button"
                aria-label={t.shell.closeBackdrop}
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen justify-between p-5">
          <div className="space-y-6">
            <div className="px-2">
              <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Cadence
              </span>
            </div>

            <nav aria-label={t.shell.primaryNav} className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.nav[item.id]}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer Controls */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAppearanceOpen(true)}
                className="flex-1 inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                  style={{ backgroundColor: preferences.accentHex }}
                  aria-hidden="true"
                />
                <span>{t.shell.appearance}</span>
              </button>

              <button
                type="button"
                onClick={toggleLanguageQuick}
                aria-label={t.common.switchLanguageAria}
                title={
                  preferences.language === 'pt-BR'
                    ? `${t.common.language}: ${t.common.portugueseBr}`
                    : `${t.common.language}: ${t.common.english}`
                }
                className="px-2 py-2 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 whitespace-nowrap"
              >
                {preferences.language === 'pt-BR' ? 'PT' : 'EN'}
              </button>

              <button
                type="button"
                onClick={handleQuickToggleTheme}
                aria-label={isDarkResolved ? t.common.switchToLight : t.common.switchToDark}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                {isDarkResolved ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="px-3 py-1.5 flex items-center gap-2.5">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent-500)] flex items-center justify-center text-xs font-semibold shrink-0"
                >
                  {userName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {userEmail}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Desktop Breadcrumb Top Bar */}
          <div className="hidden lg:flex items-center justify-between gap-8 px-8 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-sm">
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 whitespace-nowrap">
              <span>{t.common.workspace}</span>
              <span aria-hidden="true">/</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium">
                {activeNavLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={toggleLanguageQuick}
                aria-label={t.common.switchLanguageAria}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{preferences.language === 'pt-BR' ? 'PT-BR' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAppearanceOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.shell.themeAndGoals}</span>
              </button>
            </div>
          </div>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {dataLoading ? (
            <div className="space-y-4" aria-busy="true">
              <div className="h-10 w-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'dashboard' && (
                  <DashboardView
                    userName={userName}
                    todayIso={todayIso}
                    tasks={tasks}
                    habits={habits}
                    meals={meals}
                    workouts={workouts}
                    todaySnapshot={todaySnapshot}
                    courses={courses}
                    assignments={assignments}
                    preferences={preferences}
                    calendarEvents={calendarEvents}
                    onToggleTask={(id, completed) => void handleToggleTask(id, completed)}
                    onToggleHabitToday={(habit) => void handleToggleHabitDate(habit, todayIso)}
                    onNavigate={handleSelectNav}
                  />
                )}

                {activeSection === 'calendar' && (
                  <CalendarView
                    todayIso={todayIso}
                    events={calendarEvents}
                    assignments={assignments}
                    onCreateEvent={handleCreateCalendarEvent}
                    onUpdateEvent={handleUpdateCalendarEvent}
                    onDeleteEvent={handleDeleteCalendarEvent}
                  />
                )}

                {activeSection === 'tasks' && (
                  <TasksView
                    todayIso={todayIso}
                    tasks={tasks}
                    onCreateTask={handleCreateTask}
                    onToggleTask={handleToggleTask}
                    onDeleteTask={handleDeleteTask}
                  />
                )}

                {activeSection === 'habits' && (
                  <HabitsView
                    todayIso={todayIso}
                    habits={habits}
                    onCreateHabit={handleCreateHabit}
                    onToggleHabitDate={handleToggleHabitDate}
                    onDeleteHabit={handleDeleteHabit}
                  />
                )}

                {activeSection === 'fitness' && (
                  <FitnessNutritionView
                    todayIso={todayIso}
                    preferences={preferences}
                    workouts={workouts}
                    healthSnapshots={healthSnapshots}
                    meals={meals}
                    onCreateWorkout={handleCreateWorkout}
                    onDeleteWorkout={handleDeleteWorkout}
                    onSaveHealthSnapshot={handleSaveHealthSnapshot}
                    onCreateMeal={handleCreateMeal}
                    onDeleteMeal={handleDeleteMeal}
                  />
                )}

                {activeSection === 'studio' && (
                  <IdeasStudioView
                    ideas={ideas}
                    onCreateIdea={handleCreateIdea}
                    onTogglePin={handleToggleIdeaPin}
                    onDeleteIdea={handleDeleteIdea}
                  />
                )}

                {activeSection === 'college' && (
                  <CollegeHubView
                    todayIso={todayIso}
                    courses={courses}
                    assignments={assignments}
                    notes={notes}
                    onCreateCourse={handleCreateCourse}
                    onDeleteCourse={handleDeleteCourse}
                    onCreateAssignment={handleCreateAssignment}
                    onUpdateAssignmentStatus={handleUpdateAssignmentStatus}
                    onDeleteAssignment={handleDeleteAssignment}
                    onCreateNote={handleCreateNote}
                    onDeleteNote={handleDeleteNote}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

        {/* Appearance, Accent Color & Daily Goals Drawer */}
        <AppearanceDrawer
          open={appearanceOpen}
          preferences={preferences}
          userEmail={userEmail}
          userName={userName}
          isSignedIn={Boolean(user)}
          onClose={() => setAppearanceOpen(false)}
          onSavePreferences={handleSavePreferences}
          onSignOut={handleSignOut}
          onSignIn={!isNativeApp && !user ? handleLogin : undefined}
        >
          {remindersSupported() && (
            <RemindersSection
              settings={reminderSettings}
              scheduleFailed={remindersFailed}
              onChange={handleChangeReminders}
            />
          )}
          {useSandbox && (
            <BackupSection
              data={{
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
              }}
              onImport={handleImportBackup}
            />
          )}
        </AppearanceDrawer>
        <OfflineIndicator />
        {saveNotice && (
          <div
            role="alert"
            className="fixed bottom-4 inset-x-4 sm:left-auto sm:max-w-sm z-[60] flex items-start gap-3 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-800 dark:text-red-200 shadow-lg"
          >
            <span className="flex-1">{saveNotice}</span>
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              aria-label={t.shell.dismissNotice}
              className="p-1 -m-1 rounded"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </LanguageProvider>
  );
}
