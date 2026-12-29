import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  GraduationCap,
  Lock,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useDateFollowingToday } from '../hooks/useToday';
import { useLanguage } from '../i18n/LanguageContext';
import {
  FIELD_LIMITS,
  type AssignmentKind,
  type AssignmentStatus,
  type CollegeAssignment,
  type CollegeCourse,
  type CollegeNote,
} from '../types';
import { formatRelativeDue } from '../utils/plannerMath';
import { ConfirmDialog } from './ConfirmDialog';

interface CollegeHubViewProps {
  todayIso: string;
  courses: CollegeCourse[];
  assignments: CollegeAssignment[];
  notes: CollegeNote[];
  onCreateCourse: (input: Omit<CollegeCourse, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onCreateAssignment: (
    input: Omit<CollegeAssignment, 'id' | 'ownerId' | 'createdAtMs'>,
  ) => Promise<void>;
  onUpdateAssignmentStatus: (
    assignmentId: string,
    status: AssignmentStatus,
  ) => Promise<void>;
  onDeleteAssignment: (assignmentId: string) => Promise<void>;
  onCreateNote: (input: Omit<CollegeNote, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

type CollegeTab = 'assignments' | 'notes' | 'courses';

const ASSIGNMENT_KINDS: AssignmentKind[] = [
  'Assignment',
  'Project',
  'Exam',
  'Lab',
  'Presentation',
];

const NEXT_STATUS: Record<AssignmentStatus, AssignmentStatus | null> = {
  not_started: 'in_progress',
  in_progress: 'ready_to_send',
  ready_to_send: 'submitted',
  submitted: null,
};

export const CollegeHubView: React.FC<CollegeHubViewProps> = ({
  todayIso,
  courses,
  assignments,
  notes,
  onCreateCourse,
  onDeleteCourse,
  onCreateAssignment,
  onUpdateAssignmentStatus,
  onDeleteAssignment,
  onCreateNote,
  onDeleteNote,
}) => {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<CollegeTab>('assignments');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [noteQuery, setNoteQuery] = useState('');

  // Course Form
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [professor, setProfessor] = useState('');
  const [schedule, setSchedule] = useState('');
  const [credits, setCredits] = useState(4);
  const [semester, setSemester] = useState('2026-2');
  const [courseError, setCourseError] = useState<string | null>(null);

  // Assignment Form
  const [asgnTitle, setAsgnTitle] = useState('');
  const [asgnCourseId, setAsgnCourseId] = useState(courses[0]?.id || '');
  const [asgnKind, setAsgnKind] = useState<AssignmentKind>('Project');
  const [asgnDue, setAsgnDue] = useDateFollowingToday(todayIso);
  const [asgnWeight, setAsgnWeight] = useState(15);
  const [asgnNote, setAsgnNote] = useState('');
  const [asgnError, setAsgnError] = useState<string | null>(null);
  const [pendingSubmitAsgn, setPendingSubmitAsgn] = useState<CollegeAssignment | null>(null);

  // Class Note Form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCourseId, setNoteCourseId] = useState(courses[0]?.id || 'general');
  const [noteDate, setNoteDate] = useDateFollowingToday(todayIso);
  const [noteTopics, setNoteTopics] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const effectiveAsgnCourseId =
    asgnCourseId && courseMap.has(asgnCourseId) ? asgnCourseId : courses[0]?.id || '';

  const filteredAssignments = useMemo(() => {
    return assignments
      .filter((a) => courseFilter === 'all' || a.courseId === courseFilter)
      .sort((a, b) => {
        if (a.status === 'submitted' && b.status !== 'submitted') return 1;
        if (a.status !== 'submitted' && b.status === 'submitted') return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [assignments, courseFilter]);

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (courseFilter !== 'all' && n.courseId !== courseFilter) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.topics.some((topic) => topic.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [notes, courseFilter, noteQuery]);

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode.trim() || !courseName.trim()) {
      setCourseError(t.college.errCourseRequired);
      return;
    }
    setCourseError(null);
    await onCreateCourse({
      code: courseCode.trim(),
      name: courseName.trim(),
      professor: professor.trim(),
      schedule: schedule.trim(),
      credits,
      semester: semester.trim(),
    });
    setCourseCode('');
    setCourseName('');
    setProfessor('');
    setSchedule('');
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAsgnCourseId) {
      setAsgnError(t.college.errAddCourseFirst);
      return;
    }
    if (!asgnTitle.trim()) {
      setAsgnError(t.college.errWorkTitleRequired);
      return;
    }
    setAsgnError(null);
    await onCreateAssignment({
      courseId: effectiveAsgnCourseId,
      title: asgnTitle.trim(),
      kind: asgnKind,
      status: 'not_started',
      dueDate: asgnDue,
      submissionNote: asgnNote.trim(),
      weightPct: asgnWeight,
    });
    setAsgnTitle('');
    setAsgnNote('');
  };

  const handleAdvanceStatus = async (asgn: CollegeAssignment) => {
    const next = NEXT_STATUS[asgn.status];
    if (!next) return;
    if (next === 'submitted') {
      setPendingSubmitAsgn(asgn);
      return;
    }
    await onUpdateAssignmentStatus(asgn.id, next);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      setNoteError(t.college.errNoteTitleRequired);
      return;
    }
    setNoteError(null);
    const topics = noteTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await onCreateNote({
      courseId: noteCourseId || 'general',
      title: noteTitle.trim(),
      lectureDate: noteDate,
      topics,
      content: noteContent.trim(),
    });
    setNoteTitle('');
    setNoteTopics('');
    setNoteContent('');
  };

  const pendingToSendCount = assignments.filter((a) => a.status !== 'submitted').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.college.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono-num">
            {t.college.subtitle(courses.length, pendingToSendCount, notes.length)}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.college.tabsAria}
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start max-w-full overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'assignments'}
            onClick={() => setActiveTab('assignments')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'assignments'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.college.tabAssignments}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notes'}
            onClick={() => setActiveTab('notes')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'notes'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.college.tabNotes}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'courses'}
            onClick={() => setActiveTab('courses')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'courses'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.college.tabCourses}</span>
          </button>
        </div>
      </div>

      {/* Course Filter Strip (shared by Assignments & Notes) */}
      {activeTab !== 'courses' && courses.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCourseFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              courseFilter === 'all'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.college.allCourses}
          </button>
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCourseFilter(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                courseFilter === c.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {c.code} · {c.name}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: ASSIGNMENTS & PROJECTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          {courses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t.college.emptyCoursePromptTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.college.emptyCoursePromptDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] whitespace-nowrap shrink-0"
              >
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>{t.college.addCourseBtn}</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleAddAssignment}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label htmlFor="asgn-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.workTitleLabel}
                  </label>
                  <input
                    id="asgn-title"
                    type="text"
                    maxLength={FIELD_LIMITS.assignmentTitle}
                    value={asgnTitle}
                    onChange={(e) => setAsgnTitle(e.target.value)}
                    placeholder={t.college.workTitlePlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="asgn-course" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.courseLabel}
                  </label>
                  <select
                    id="asgn-course"
                    value={effectiveAsgnCourseId}
                    onChange={(e) => setAsgnCourseId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="asgn-kind" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.common.type}
                  </label>
                  <select
                    id="asgn-kind"
                    value={asgnKind}
                    onChange={(e) => setAsgnKind(e.target.value as AssignmentKind)}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {ASSIGNMENT_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {t.enums.assignmentKind[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="asgn-due" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.dueDateLabel}
                  </label>
                  <input
                    id="asgn-due"
                    type="date"
                    value={asgnDue}
                    onChange={(e) => setAsgnDue(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="asgn-weight" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1 whitespace-nowrap">
                    {t.college.weightPctShort}
                  </label>
                  <input
                    id="asgn-weight"
                    type="number"
                    min={0}
                    max={100}
                    value={asgnWeight}
                    onChange={(e) => setAsgnWeight(Number(e.target.value))}
                    className="w-full px-2 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label htmlFor="asgn-note" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.submissionNoteLabel}
                  </label>
                  <input
                    id="asgn-note"
                    type="text"
                    maxLength={FIELD_LIMITS.assignmentNote}
                    value={asgnNote}
                    onChange={(e) => setAsgnNote(e.target.value)}
                    placeholder={t.college.submissionNotePlaceholder}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.college.addWorkBtn}</span>
                </button>
              </div>

              {asgnError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {asgnError}
                </p>
              )}
            </form>
          )}

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredAssignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t.college.emptyAssignments}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAssignments.map((asgn) => {
                  const course = courseMap.get(asgn.courseId);
                  const due = formatRelativeDue(asgn.dueDate, todayIso, language);
                  const next = NEXT_STATUS[asgn.status];

                  return (
                    <li
                      key={asgn.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          {asgn.status === 'submitted' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          )}
                          <p
                            className={`text-sm font-semibold break-words ${
                              asgn.status === 'submitted'
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {asgn.title}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {course && (
                            <>
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {course.code}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{t.enums.assignmentKind[asgn.kind]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{t.college.weightSuffix(asgn.weightPct)}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono-num ${
                              asgn.status !== 'submitted' && due.tone === 'overdue'
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : asgn.status !== 'submitted' && (due.tone === 'today' || due.tone === 'soon')
                                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                                  : ''
                            }`}
                          >
                            {due.label} ({asgn.dueDate})
                          </span>
                        </div>

                        {asgn.submissionNote && (
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {asgn.submissionNote}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {t.enums.assignmentStatus[asgn.status]}
                        </span>

                        {next ? (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(asgn)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[var(--accent-500)] hover:text-[var(--accent-link)] transition-colors whitespace-nowrap"
                          >
                            {t.college.markStatusBtn(t.enums.assignmentStatus[next])}
                          </button>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
                            title={t.college.lockedTitle}
                          >
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.college.lockedLabel}</span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteAssignment(asgn.id)}
                          aria-label={t.college.deleteAssignmentAria(asgn.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: CLASS NOTES */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddNote}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
              {t.college.newClassNoteTitle}
            </h2>

            <div>
              <label htmlFor="note-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.college.lectureTitleLabel}
              </label>
              <input
                id="note-title"
                type="text"
                maxLength={FIELD_LIMITS.noteTitle}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder={t.college.lectureTitlePlaceholder}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="note-course" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.courseLabel}
                </label>
                <select
                  id="note-course"
                  value={noteCourseId}
                  onChange={(e) => setNoteCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="general">{t.college.generalStudy}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="note-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.lectureDateLabel}
                </label>
                <input
                  id="note-date"
                  type="date"
                  value={noteDate}
                  onChange={(e) => setNoteDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="note-topics" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.college.keyTopicsLabel}
              </label>
              <input
                id="note-topics"
                type="text"
                value={noteTopics}
                onChange={(e) => setNoteTopics(e.target.value)}
                placeholder={t.college.keyTopicsPlaceholder}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="note-content" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.common.notes}
              </label>
              <textarea
                id="note-content"
                rows={7}
                maxLength={FIELD_LIMITS.noteContent}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder={t.college.noteContentPlaceholder}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 leading-relaxed"
              />
            </div>

            {noteError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {noteError}
              </p>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.college.saveClassNoteBtn}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.college.searchNotesAria}
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder={t.college.searchNotesPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t.college.emptyNotes}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredNotes.map((note) => {
                  const course = courseMap.get(note.courseId);
                  return (
                    <article
                      key={note.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                            {note.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                            {course ? `${course.code} · ${course.name}` : t.college.generalStudy} ·{' '}
                            {note.lectureDate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label={t.college.deleteNoteAria(note.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {note.topics.length > 0 && (
                        <p className="text-xs text-[var(--accent-500)] font-medium">
                          {t.college.topicsPrefix} {note.topics.join(' · ')}
                        </p>
                      )}

                      {note.content && (
                        <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {note.content}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COURSES */}
      {activeTab === 'courses' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCourse}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-2">
                <label htmlFor="course-code" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.courseCodeLabel}
                </label>
                <input
                  id="course-code"
                  type="text"
                  maxLength={FIELD_LIMITS.courseCode}
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder={t.college.courseCodePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="course-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.courseTitleLabel}
                </label>
                <input
                  id="course-name"
                  type="text"
                  maxLength={FIELD_LIMITS.courseName}
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder={t.college.courseTitlePlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="course-prof" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.professorLabel}
                </label>
                <input
                  id="course-prof"
                  type="text"
                  maxLength={FIELD_LIMITS.courseProfessor}
                  value={professor}
                  onChange={(e) => setProfessor(e.target.value)}
                  placeholder={t.college.professorPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="course-schedule" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.college.scheduleRoomLabel}
                </label>
                <input
                  id="course-schedule"
                  type="text"
                  maxLength={FIELD_LIMITS.courseSchedule}
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder={t.college.scheduleRoomPlaceholder}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <label htmlFor="course-credits" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.creditsLabel}
                  </label>
                  <input
                    id="course-credits"
                    type="number"
                    min={0}
                    max={20}
                    value={credits}
                    onChange={(e) => setCredits(Number(e.target.value))}
                    className="w-20 px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="course-sem" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t.college.semesterLabel}
                  </label>
                  <input
                    id="course-sem"
                    type="text"
                    maxLength={FIELD_LIMITS.courseSemester}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-32 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.college.addCourseBtn}</span>
              </button>
            </div>

            {courseError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {courseError}
              </p>
            )}
          </form>

          {courses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.college.emptyCourses}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {courses.map((course) => {
                const openWorks = assignments.filter(
                  (a) => a.courseId === course.id && a.status !== 'submitted',
                ).length;
                const courseNotesCount = notes.filter((n) => n.courseId === course.id).length;

                return (
                  <article
                    key={course.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono-num font-semibold text-[var(--accent-500)]">
                          {course.code} · {t.college.creditsCount(course.credits)}
                        </p>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                          {course.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteCourse(course.id)}
                        aria-label={t.college.deleteCourseAria(course.code)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                      {course.professor && (
                        <p>
                          {t.college.instructorPrefix} {course.professor}
                        </p>
                      )}
                      {course.schedule && (
                        <p>
                          {t.college.schedulePrefix} {course.schedule}
                        </p>
                      )}
                      {course.semester && (
                        <p>
                          {t.college.termPrefix} {course.semester}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono-num text-slate-600 dark:text-slate-300">
                      <span>{t.college.pendingWorksCount(openWorks)}</span>
                      <span>{t.college.notesCountLabel(courseNotesCount)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingSubmitAsgn !== null}
        title={t.college.confirmSubmitTitle}
        description={t.college.confirmSubmitDesc}
        details={
          pendingSubmitAsgn
            ? [
                t.college.detailWork(pendingSubmitAsgn.title),
                t.college.detailDueWeight(pendingSubmitAsgn.dueDate, pendingSubmitAsgn.weightPct),
              ]
            : []
        }
        confirmLabel={t.college.confirmSubmitBtn}
        onConfirm={async () => {
          if (!pendingSubmitAsgn) return;
          await onUpdateAssignmentStatus(pendingSubmitAsgn.id, 'submitted');
          setPendingSubmitAsgn(null);
        }}
        onCancel={() => setPendingSubmitAsgn(null)}
      />
    </div>
  );
};
