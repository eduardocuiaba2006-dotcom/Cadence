import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useDateFollowingToday } from '../hooks/useToday';
import { useLanguage } from '../i18n/LanguageContext';
import {
  FIELD_LIMITS,
  type TaskCategory,
  type TaskItem,
  type TaskPriority,
} from '../types';
import { formatRelativeDue } from '../utils/plannerMath';

interface TasksViewProps {
  todayIso: string;
  tasks: TaskItem[];
  onCreateTask: (input: Omit<TaskItem, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onToggleTask: (taskId: string, completed: boolean) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const CATEGORIES: TaskCategory[] = ['Personal', 'Work', 'College', 'Fitness', 'Design'];
const PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];

export const TasksView: React.FC<TasksViewProps> = ({
  todayIso,
  tasks,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const { language, t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TaskCategory>('All');
  const [queryText, setQueryText] = useState('');

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useDateFollowingToday(todayIso);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return tasks.filter((tk) => {
      if (statusFilter === 'active' && tk.completed) return false;
      if (statusFilter === 'completed' && !tk.completed) return false;
      if (categoryFilter !== 'All' && tk.category !== categoryFilter) return false;
      if (q && !tk.title.toLowerCase().includes(q) && !tk.notes.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tasks, statusFilter, categoryFilter, queryText]);

  const activeCount = tasks.filter((tk) => !tk.completed).length;
  const completedCount = tasks.length - activeCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(t.tasks.errTitleRequired);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onCreateTask({
        title: title.trim(),
        notes: notes.trim(),
        dueDate,
        priority,
        category,
        completed: false,
      });
      setTitle('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.tasks.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono-num">
            {t.tasks.subtitle(activeCount, completedCount)}
          </p>
        </div>

        {/* Status Segmented Filter */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.tasks.statusTabs[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="task-title-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t.tasks.taskTitleLabel}
            </label>
            <input
              id="task-title-input"
              type="text"
              maxLength={FIELD_LIMITS.taskTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.tasks.taskTitlePlaceholder}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-category-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.tasks.categoryLabel}
              </label>
              <select
                id="task-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.enums.taskCategory[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-priority-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.tasks.priorityLabel}
              </label>
              <select
                id="task-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {t.enums.taskPriority[p]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.tasks.dueDateLabel}
              </label>
              <input
                id="task-due-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label htmlFor="task-notes-input" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t.common.notesOptional}
            </label>
            <input
              id="task-notes-input"
              type="text"
              maxLength={FIELD_LIMITS.taskNotes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.tasks.notesPlaceholder}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? t.tasks.adding : t.tasks.addTask}</span>
          </button>
        </div>

        {formError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}
      </form>

      {/* Search & Category Filter Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t.tasks.searchAria}
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t.tasks.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat === 'All' ? t.common.all : t.enums.taskCategory[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {tasks.length === 0 ? t.tasks.emptyNoneTitle : t.tasks.emptyFilteredTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tasks.length === 0 ? t.tasks.emptyNoneDesc : t.tasks.emptyFilteredDesc}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((task) => {
              const due = formatRelativeDue(task.dueDate, todayIso, language);
              return (
                <li
                  key={task.id}
                  className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      type="button"
                      onClick={() => onToggleTask(task.id, !task.completed)}
                      aria-label={t.tasks.toggleTaskAria(task.completed, task.title)}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                        task.completed
                          ? 'bg-[var(--accent-500)] border-[var(--accent-500)] text-[var(--accent-contrast)]'
                          : 'border-slate-300 dark:border-slate-700 hover:border-[var(--accent-500)]'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </motion.button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`text-sm font-medium break-words ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                          {task.notes}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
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
                                !task.completed && due.tone === 'overdue'
                                  ? 'text-red-600 dark:text-red-400 font-medium'
                                  : !task.completed && due.tone === 'today'
                                    ? 'text-[var(--accent-500)] font-medium'
                                    : ''
                              }`}
                            >
                              {due.label} ({task.dueDate})
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={t.tasks.deleteTaskAria(task.title)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
