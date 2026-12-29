import React from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Dumbbell,
  Flame,
  GraduationCap,
  Plus,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  CalendarEvent,
  CalendarEventCategory,
  CollegeAssignment,
  CollegeCourse,
  HabitItem,
  HealthSnapshot,
  MealEntry,
  NavSection,
  TaskItem,
  UserPreferences,
  WorkoutSession,
} from '../types';
import {
  buildDailyGoalsSummary,
  calculateCurrentStreak,
  calculateMacroProgress,
  formatCalendarTimeRange,
  formatRelativeDue,
  parseISODate,
  sortCalendarEvents,
} from '../utils/plannerMath';

interface DashboardViewProps {
  userName: string;
  todayIso: string;
  tasks: TaskItem[];
  habits: HabitItem[];
  meals: MealEntry[];
  workouts: WorkoutSession[];
  todaySnapshot: HealthSnapshot | null;
  courses: CollegeCourse[];
  assignments: CollegeAssignment[];
  preferences: UserPreferences;
  calendarEvents: CalendarEvent[];
  onToggleTask: (taskId: string, completed: boolean) => void;
  onToggleHabitToday: (habit: HabitItem) => void;
  onNavigate: (section: NavSection) => void;
}

const CATEGORY_DOT_CLASS: Record<CalendarEventCategory, string> = {
  Personal: 'bg-sky-500',
  College: 'bg-amber-500',
  Fitness: 'bg-emerald-500',
  Work: 'bg-violet-500',
  Other: 'bg-slate-400',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  userName,
  todayIso,
  tasks,
  habits,
  meals,
  workouts,
  todaySnapshot,
  courses,
  assignments,
  preferences,
  calendarEvents,
  onToggleTask,
  onToggleHabitToday,
  onNavigate,
}) => {
  const { language, locale, t } = useLanguage();

  const summary = buildDailyGoalsSummary({
    todayIso,
    tasks,
    habits,
    meals,
    workouts,
    todaySnapshot,
    assignments,
    preferences,
  });

  const calProgress = calculateMacroProgress(summary.caloriesConsumed, summary.calorieGoal);
  const taskPct =
    summary.tasksDueTodayOrOpen > 0
      ? Math.round((summary.tasksCompletedToday / summary.tasksDueTodayOrOpen) * 100)
      : 0;
  const habitPct =
    summary.habitsTotal > 0
      ? Math.round((summary.habitsDoneToday / summary.habitsTotal) * 100)
      : 0;

  const todayEvents = sortCalendarEvents(
    calendarEvents.filter((ev) => ev.date === todayIso),
  );

  const openTasks = tasks
    .filter((tk) => !tk.completed)
    .sort((a, b) => {
      const pOrder = { high: 0, medium: 1, low: 2 };
      if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
      return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
    })
    .slice(0, 6);

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const upcomingCollege = assignments
    .filter((a) => a.status !== 'submitted')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const todayLabelRaw = parseISODate(todayIso).toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const todayLabel = todayLabelRaw.charAt(0).toUpperCase() + todayLabelRaw.slice(1);

  const firstName = userName.split(' ')[0] || t.common.thereFallback;

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{todayLabel}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            {t.dashboard.greeting(firstName)}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.dashboard.quickTask}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fitness')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Dumbbell className="w-4 h-4" aria-hidden="true" />
            <span>{t.dashboard.logWorkout}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Daily Goals KPI Strip */}
      <section
        aria-label={t.dashboard.dailyGoalsAria}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.tasksCompleted}</span>
            <span className="font-mono-num">{taskPct}%</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
              {summary.tasksCompletedToday}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400 font-mono-num">
              / {summary.tasksDueTodayOrOpen}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-500)] transition-all duration-300"
              style={{ width: `${taskPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.habitsCheckedToday}</span>
            <span className="font-mono-num">{habitPct}%</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
              {summary.habitsDoneToday}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400 font-mono-num">
              / {summary.habitsTotal}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-500)] transition-all duration-300"
              style={{ width: `${habitPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.dashboard.nutritionTarget}</span>
            <span className="font-mono-num">{t.dashboard.proteinGram(summary.proteinConsumed)}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
              {summary.caloriesConsumed.toLocaleString(locale)}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400 font-mono-num">
              / {summary.calorieGoal.toLocaleString(locale)} kcal
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                calProgress.isOver ? 'bg-amber-500' : 'bg-[var(--accent-500)]'
              }`}
              style={{ width: `${calProgress.pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate">{t.dashboard.training}</span>
            <span className="font-mono-num whitespace-nowrap shrink-0">
              {t.dashboard.workouts7d(summary.workoutsThisWeek)}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
              {summary.stepsToday.toLocaleString(locale)}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">{t.dashboard.stepsUnit}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-500)] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.round((summary.stepsToday / 10000) * 100))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Schedule + Priority Tasks */}
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Standalone Calendar Agenda */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {t.dashboard.todaySchedule}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>{t.dashboard.openCalendar}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {todayEvents.length === 0 ? (
              <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.dashboard.noEventsToday}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap text-left"
                >
                  {t.dashboard.scheduleEvent}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {todayEvents.map((ev) => (
                  <li key={ev.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          CATEGORY_DOT_CLASS[ev.category] || CATEGORY_DOT_CLASS.Personal
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {ev.title}
                        </p>
                        {ev.location && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {ev.location}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {formatCalendarTimeRange(ev, language, t.dashboard.allDay)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Priority Open Tasks */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.dashboard.priorityTasks}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap"
              >
                <span>{t.dashboard.viewAllTasks}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {openTasks.length === 0 ? (
              <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.dashboard.noOpenTasks}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="text-xs font-medium text-[var(--accent-500)] hover:underline whitespace-nowrap text-left"
                >
                  {t.dashboard.addFirstTask}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {openTasks.map((task) => {
                  const due = formatRelativeDue(task.dueDate, todayIso, language);
                  return (
                    <li key={task.id} className="py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id, !task.completed)}
                        aria-label={t.dashboard.markTaskCompleteAria(task.title)}
                        className="mt-0.5 w-5 h-5 rounded-md border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:border-[var(--accent-500)] transition-colors shrink-0"
                      >
                        {task.completed && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-500)]" aria-hidden="true" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 break-words">
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{t.enums.taskCategory[task.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              task.priority === 'high'
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : task.priority === 'medium'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : ''
                            }
                          >
                            {t.dashboard.prioritySuffix(t.enums.taskPriority[task.priority])}
                          </span>
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono-num ${
                                  due.tone === 'overdue'
                                    ? 'text-red-600 dark:text-red-400 font-medium'
                                    : due.tone === 'today'
                                      ? 'text-[var(--accent-500)] font-medium'
                                      : ''
                                }`}
                              >
                                {due.label}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Habits Today + Upcoming College Submissions */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {t.dashboard.dailyHabits}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap"
              >
                <span>{t.dashboard.manage}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {habits.length === 0 ? (
              <div className="py-6 space-y-2">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.dashboard.noHabitsYet}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('habits')}
                  className="text-xs font-medium text-[var(--accent-500)] hover:underline"
                >
                  {t.dashboard.createFirstHabit}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {habits.slice(0, 6).map((habit) => {
                  const doneToday = habit.completedDates.includes(todayIso);
                  const streak = calculateCurrentStreak(habit.completedDates, todayIso);
                  return (
                    <li key={habit.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleHabitToday(habit)}
                        aria-label={t.dashboard.toggleHabitAria(doneToday, habit.name)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1 group"
                      >
                        <motion.span
                          whileTap={{ scale: 0.9 }}
                          className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                            doneToday
                              ? 'bg-[var(--accent-500)] border-[var(--accent-500)] text-[var(--accent-contrast)]'
                              : 'border-slate-300 dark:border-slate-700 group-hover:border-[var(--accent-500)]'
                          }`}
                        >
                          {doneToday && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </motion.span>
                        <span
                          className={`text-sm truncate ${
                            doneToday
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'font-medium text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {habit.name}
                        </span>
                      </button>
                      <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                        {t.dashboard.streakDays(streak)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {t.dashboard.upcomingCollegeWork}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('college')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>{t.dashboard.collegeHub}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {upcomingCollege.length === 0 ? (
              <div className="py-6 space-y-2">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.dashboard.noPendingAssignments}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('college')}
                  className="text-xs font-medium text-[var(--accent-500)] hover:underline"
                >
                  {t.dashboard.openCollegeHub}
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                {upcomingCollege.map((asgn) => {
                  const course = courseMap.get(asgn.courseId);
                  const due = formatRelativeDue(asgn.dueDate, todayIso, language);
                  return (
                    <li key={asgn.id} className="py-3 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {asgn.title}
                        </p>
                        <span
                          className={`text-xs font-mono-num shrink-0 ${
                            due.tone === 'overdue'
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : due.tone === 'today' || due.tone === 'soon'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {due.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {course ? `${course.code} · ` : ''}
                        {t.enums.assignmentKind[asgn.kind]} · {t.enums.assignmentStatus[asgn.status]}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
