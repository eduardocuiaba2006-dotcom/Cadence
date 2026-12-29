import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { FIELD_LIMITS, type HabitCategory, type HabitItem } from '../types';
import {
  calculateCurrentStreak,
  calculateLongestStreak,
  calculateWeeklyAdherence,
  getRollingDays,
  parseISODate,
} from '../utils/plannerMath';

interface HabitsViewProps {
  todayIso: string;
  habits: HabitItem[];
  onCreateHabit: (input: {
    name: string;
    category: HabitCategory;
    targetDaysPerWeek: number;
  }) => Promise<void>;
  onToggleHabitDate: (habit: HabitItem, dateIso: string) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
}

const HABIT_CATEGORIES: HabitCategory[] = ['Health', 'Study', 'Focus', 'Routine'];

export const HabitsView: React.FC<HabitsViewProps> = ({
  todayIso,
  habits,
  onCreateHabit,
  onToggleHabitDate,
  onDeleteHabit,
}) => {
  const { locale, t } = useLanguage();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(5);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const rollingDays = useMemo(() => getRollingDays(todayIso, 7), [todayIso]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(t.habits.errNameRequired);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onCreateHabit({
        name: name.trim(),
        category,
        targetDaysPerWeek,
      });
      setName('');
    } finally {
      setSaving(false);
    }
  };

  const todayDone = habits.filter((h) => h.completedDates.includes(todayIso)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.habits.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono-num">
          {t.habits.subtitle(todayDone, habits.length)}
        </p>
      </div>

      {/* Add Habit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="habit-name-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t.habits.newHabitLabel}
            </label>
            <input
              id="habit-name-input"
              type="text"
              maxLength={FIELD_LIMITS.habitName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.habits.newHabitPlaceholder}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="habit-cat-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.habits.categoryLabel}
              </label>
              <select
                id="habit-cat-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.enums.habitCategory[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="habit-target-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.habits.weeklyGoalLabel}
              </label>
              <select
                id="habit-target-select"
                value={targetDaysPerWeek}
                onChange={(e) => setTargetDaysPerWeek(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {t.habits.daysPerWeekOption(n)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.habits.addHabit}</span>
              </button>
            </div>
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}
      </form>

      {/* Rolling 7-Day Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        {habits.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {t.habits.emptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.habits.emptyDesc}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-5 font-medium">{t.habits.colHabit}</th>
                {rollingDays.map((iso) => {
                  const dt = parseISODate(iso);
                  const isToday = iso === todayIso;
                  const weekdayShort = dt
                    .toLocaleDateString(locale, { weekday: 'short' })
                    .replace(/\.$/, '');
                  return (
                    <th key={iso} className="py-3.5 px-2 text-center font-medium w-12">
                      <span className="block text-[11px] capitalize">{weekdayShort}</span>
                      <span
                        className={`font-mono-num text-xs ${
                          isToday ? 'text-[var(--accent-500)] font-semibold' : ''
                        }`}
                      >
                        {dt.getDate()}
                      </span>
                    </th>
                  );
                })}
                <th className="py-3.5 px-4 text-right font-medium">{t.habits.colStreak}</th>
                <th className="py-3.5 px-4 text-right font-medium">{t.habits.colGoal7d}</th>
                <th className="py-3.5 px-3 w-12">
                  <span className="sr-only">{t.common.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {habits.map((habit) => {
                const currentStreak = calculateCurrentStreak(habit.completedDates, todayIso);
                const longestStreak = calculateLongestStreak(habit.completedDates);
                const adherence = calculateWeeklyAdherence(habit, todayIso);

                return (
                  <tr
                    key={habit.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {habit.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {t.enums.habitCategory[habit.category]} · {t.habits.bestStreak(longestStreak)}
                      </p>
                    </td>

                    {rollingDays.map((iso) => {
                      const checked = habit.completedDates.includes(iso);
                      return (
                        <td key={iso} className="py-3.5 px-2 text-center">
                          <motion.button
                            whileTap={{ scale: 0.88 }}
                            type="button"
                            onClick={() => onToggleHabitDate(habit, iso)}
                            aria-label={t.habits.toggleDateAria(checked, habit.name, iso)}
                            aria-pressed={checked}
                            className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors ${
                              checked
                                ? 'bg-[var(--accent-500)] border-[var(--accent-500)] text-[var(--accent-contrast)]'
                                : 'border-slate-200 dark:border-slate-700 hover:border-[var(--accent-500)] text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </motion.button>
                        </td>
                      );
                    })}

                    <td className="py-3.5 px-4 text-right font-mono-num text-sm text-slate-800 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Flame
                          className={`w-3.5 h-3.5 ${
                            currentStreak > 0 ? 'text-[var(--accent-500)]' : 'text-slate-300 dark:text-slate-700'
                          }`}
                          aria-hidden="true"
                        />
                        {currentStreak}d
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono-num text-xs text-slate-600 dark:text-slate-300">
                      {adherence.completedInWindow}/{adherence.target} ({adherence.pct}%)
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        aria-label={t.habits.deleteHabitAria(habit.name)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
