import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useBackHandler } from '../hooks/useBackHandler';
import { useDateFollowingToday } from '../hooks/useToday';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  CalendarEvent,
  CalendarEventCategory,
  CalendarEventDraft,
  CollegeAssignment,
} from '../types';
import {
  formatCalendarTimeRange,
  getMonthGrid,
  parseISODate,
  sortCalendarEvents,
} from '../utils/plannerMath';
import { ConfirmDialog } from './ConfirmDialog';

interface CalendarViewProps {
  todayIso: string;
  events: CalendarEvent[];
  assignments: CollegeAssignment[];
  onCreateEvent: (draft: CalendarEventDraft) => Promise<void>;
  onUpdateEvent: (eventId: string, draft: CalendarEventDraft) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
}

const CATEGORIES: CalendarEventCategory[] = ['Personal', 'College', 'Fitness', 'Work', 'Other'];

const CATEGORY_DOT_CLASS: Record<CalendarEventCategory, string> = {
  Personal: 'bg-sky-500',
  College: 'bg-amber-500',
  Fitness: 'bg-emerald-500',
  Work: 'bg-violet-500',
  Other: 'bg-slate-400',
};

const CATEGORY_TEXT_CLASS: Record<CalendarEventCategory, string> = {
  Personal: 'text-sky-700 dark:text-sky-400',
  College: 'text-amber-700 dark:text-amber-400',
  Fitness: 'text-emerald-700 dark:text-emerald-400',
  Work: 'text-violet-700 dark:text-violet-400',
  Other: 'text-slate-600 dark:text-slate-400',
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  todayIso,
  events,
  assignments,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const { language, locale, t } = useLanguage();
  const initial = parseISODate(todayIso);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [selectedDay, setSelectedDay] = useDateFollowingToday(todayIso);
  const [showCollegeOverlay, setShowCollegeOverlay] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CalendarEventCategory | 'All'>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<CalendarEventDraft>({
    title: '',
    date: todayIso,
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    location: '',
    notes: '',
    category: 'Personal',
  });

  useBackHandler(formOpen, () => setFormOpen(false));

  const [pendingDelete, setPendingDelete] = useState<CalendarEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const filteredEvents = useMemo(() => {
    const base =
      categoryFilter === 'All'
        ? events
        : events.filter((ev) => ev.category === categoryFilter);
    return sortCalendarEvents(base);
  }, [events, categoryFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      if (!ev.date) continue;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [filteredEvents]);

  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, CollegeAssignment[]>();
    if (!showCollegeOverlay) return map;
    for (const asgn of assignments) {
      if (asgn.status === 'submitted') continue;
      const list = map.get(asgn.dueDate) || [];
      list.push(asgn);
      map.set(asgn.dueDate, list);
    }
    return map;
  }, [assignments, showCollegeOverlay]);

  const monthHeadingRaw = new Date(viewYear, viewMonth, 1).toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  const monthHeading = monthHeadingRaw.charAt(0).toUpperCase() + monthHeadingRaw.slice(1);

  const selectedDayHeadingRaw = parseISODate(selectedDay).toLocaleDateString(locale, {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
  });
  const selectedDayHeading =
    selectedDayHeadingRaw.charAt(0).toUpperCase() + selectedDayHeadingRaw.slice(1);

  const selectedDayEvents = eventsByDate.get(selectedDay) || [];
  const selectedDayAssignments = assignmentsByDate.get(selectedDay) || [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const openNewEventForm = () => {
    setFormError(null);
    setDraft({
      title: '',
      date: selectedDay,
      startTime: '09:00',
      endTime: '10:00',
      allDay: false,
      location: '',
      notes: '',
      category: categoryFilter === 'All' ? 'Personal' : categoryFilter,
    });
    setFormOpen(true);
  };

  const openEditEventForm = (ev: CalendarEvent) => {
    setFormError(null);
    setDraft({
      id: ev.id,
      title: ev.title,
      date: ev.date || selectedDay,
      startTime: ev.startTime || '09:00',
      endTime: ev.endTime || '10:00',
      allDay: ev.allDay,
      location: ev.location || '',
      notes: ev.notes || '',
      category: ev.category || 'Personal',
    });
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setFormError(t.calendar.errTitleRequired);
      return;
    }
    if (!draft.date) {
      setFormError(t.calendar.errDateRequired);
      return;
    }
    if (!draft.allDay && draft.startTime && draft.endTime && draft.endTime < draft.startTime) {
      setFormError(t.calendar.errEndBeforeStart);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const normalized: CalendarEventDraft = {
        ...draft,
        title: draft.title.trim(),
        location: draft.location.trim(),
        notes: draft.notes.trim(),
        startTime: draft.allDay ? '' : draft.startTime,
        endTime: draft.allDay ? '' : draft.endTime,
      };
      if (draft.id) {
        await onUpdateEvent(draft.id, normalized);
      } else {
        await onCreateEvent(normalized);
      }
      setSelectedDay(draft.date);
      const targetDate = parseISODate(draft.date);
      setViewYear(targetDate.getFullYear());
      setViewMonth(targetDate.getMonth());
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.calendar.errSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteEvent(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.calendar.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.calendar.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewEventForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.calendar.newEvent}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        role="group"
        aria-label={t.calendar.categoryFilterAria}
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setCategoryFilter('All')}
          aria-pressed={categoryFilter === 'All'}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            categoryFilter === 'All'
              ? 'border-[var(--accent-500)] bg-[var(--accent-soft)] text-[var(--accent-link)]'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {t.calendar.allCategories}
        </button>
        {CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                active
                  ? 'border-[var(--accent-500)] bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${CATEGORY_DOT_CLASS[cat]}`}
                aria-hidden="true"
              />
              <span>{t.enums.calendarCategory[cat]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label={t.calendar.prevMonthAria}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white min-w-[164px] text-center">
                {monthHeading}
              </h2>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label={t.calendar.nextMonthAria}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCollegeOverlay}
                  onChange={(e) => setShowCollegeOverlay(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 accent-[var(--accent-500)]"
                />
                <span>{t.calendar.showCollegeDeadlines}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const dt = parseISODate(todayIso);
                  setViewYear(dt.getFullYear());
                  setViewMonth(dt.getMonth());
                  setSelectedDay(todayIso);
                }}
                className="text-xs font-medium text-[var(--accent-link)] hover:underline whitespace-nowrap"
              >
                {t.calendar.today}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400 pb-2">
            {t.calendar.weekdays.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dayEvs = eventsByDate.get(cell.iso) || [];
              const dayAsgns = assignmentsByDate.get(cell.iso) || [];
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDay;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDay(cell.iso)}
                  aria-label={t.calendar.cellAria(cell.iso, dayEvs.length, dayAsgns.length)}
                  className={`min-h-[72px] sm:min-h-[82px] p-1.5 sm:p-2 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-500)] bg-[var(--accent-soft)]'
                      : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  } ${!cell.inCurrentMonth ? 'opacity-45' : ''}`}
                >
                  <span
                    className={`font-mono-num text-xs font-medium inline-flex items-center justify-center w-6 h-6 rounded-full ${
                      isToday
                        ? 'bg-[var(--accent-500)] text-[var(--accent-contrast)]'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  <div className="space-y-0.5 w-full overflow-hidden">
                    {dayEvs.slice(0, 2).map((ev) => (
                      <div key={ev.id} className="flex items-center gap-1 min-w-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            CATEGORY_DOT_CLASS[ev.category] || CATEGORY_DOT_CLASS.Personal
                          }`}
                          aria-hidden="true"
                        />
                        <p className="text-[11px] leading-tight truncate text-slate-700 dark:text-slate-200 font-medium">
                          {ev.title}
                        </p>
                      </div>
                    ))}
                    {dayAsgns.slice(0, 1).map((a) => (
                      <p
                        key={a.id}
                        className="text-[11px] leading-tight truncate text-amber-700 dark:text-amber-400"
                      >
                        {t.calendar.duePrefix} {a.title}
                      </p>
                    ))}
                    {dayEvs.length + dayAsgns.length > 3 && (
                      <p className="text-[10px] font-mono-num text-slate-400">
                        {t.calendar.moreCount(dayEvs.length + dayAsgns.length - 3)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Side: Selected Day Agenda + Event Editor */}
        <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {selectedDayHeading}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                {t.calendar.daySummary(selectedDayEvents.length, selectedDayAssignments.length)}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewEventForm}
              aria-label={t.calendar.addEventOnDateAria(selectedDay)}
              className="p-2 rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {formOpen && (
            <form
              onSubmit={handleSubmitForm}
              className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {draft.id ? t.calendar.editEventTitle : t.calendar.newEventTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {t.common.cancel}
                </button>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {formError}
                </p>
              )}

              <div>
                <label
                  htmlFor="cal-title"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {t.common.title}
                </label>
                <input
                  id="cal-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder={t.calendar.titlePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cal-date"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    {t.common.date}
                  </label>
                  <input
                    id="cal-date"
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cal-category"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    {t.calendar.categoryLabel}
                  </label>
                  <select
                    id="cal-category"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as CalendarEventCategory })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.enums.calendarCategory[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allDay}
                  onChange={(e) => setDraft({ ...draft, allDay: e.target.checked })}
                  className="rounded accent-[var(--accent-500)]"
                />
                <span>{t.calendar.allDayEvent}</span>
              </label>

              {!draft.allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cal-start"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.calendar.startTime}
                    </label>
                    <input
                      id="cal-start"
                      type="time"
                      value={draft.startTime}
                      onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cal-end"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.calendar.endTime}
                    </label>
                    <input
                      id="cal-end"
                      type="time"
                      value={draft.endTime}
                      onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="cal-location"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {t.calendar.locationOptional}
                </label>
                <input
                  id="cal-location"
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  placeholder={t.calendar.locationPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="cal-notes"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {t.common.notesOptional}
                </label>
                <textarea
                  id="cal-notes"
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors disabled:opacity-60"
              >
                {saving
                  ? t.common.saving
                  : draft.id
                    ? t.calendar.saveChanges
                    : t.calendar.addEventBtn}
              </button>
            </form>
          )}

          {selectedDayEvents.length === 0 && selectedDayAssignments.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              {t.calendar.emptyDay}
            </p>
          ) : (
            <div className="space-y-4">
              {selectedDayEvents.length > 0 && (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {selectedDayEvents.map((ev) => (
                    <li key={ev.id} className="py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                CATEGORY_DOT_CLASS[ev.category] || CATEGORY_DOT_CLASS.Personal
                              }`}
                              aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 break-words">
                              {ev.title}
                            </p>
                          </div>
                          <p
                            className={`text-[11px] font-medium pl-4 ${
                              CATEGORY_TEXT_CLASS[ev.category] || CATEGORY_TEXT_CLASS.Personal
                            }`}
                          >
                            {t.enums.calendarCategory[ev.category]}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditEventForm(ev)}
                            aria-label={t.calendar.editEventAria(ev.title)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(ev)}
                            aria-label={t.calendar.deleteEventAria(ev.title)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pl-4 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {formatCalendarTimeRange(ev, language, t.dashboard.allDay)}
                        </span>
                        {ev.location && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {ev.location}
                          </span>
                        )}
                      </div>
                      {ev.notes && (
                        <p className="text-xs pl-4 text-slate-600 dark:text-slate-400 leading-relaxed">
                          {ev.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {selectedDayAssignments.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {t.calendar.collegeDeadlinesOnDate}
                  </p>
                  <ul className="space-y-1.5">
                    {selectedDayAssignments.map((a) => (
                      <li
                        key={a.id}
                        className="text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{a.title}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                          {t.enums.assignmentKind[a.kind]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Delete Event Confirmation Dialog */}
      <ConfirmDialog
        open={pendingDelete !== null}
        busy={deleting}
        tone="danger"
        title={t.calendar.confirmDeleteTitle}
        description={t.calendar.confirmDeleteDesc}
        details={
          pendingDelete
            ? [
                t.calendar.detailEvent(pendingDelete.title),
                t.calendar.detailTime(
                  pendingDelete.date,
                  formatCalendarTimeRange(pendingDelete, language, t.dashboard.allDay),
                ),
              ]
            : []
        }
        confirmLabel={t.calendar.confirmDeleteBtn}
        onConfirm={executeDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
