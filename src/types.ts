export type NavSection =
  | 'dashboard'
  | 'calendar'
  | 'tasks'
  | 'habits'
  | 'fitness'
  | 'studio'
  | 'college';

export type ThemeMode = 'light' | 'dark' | 'system';
export type WeightUnit = 'kg' | 'lb';
export type AppLanguage = 'pt-BR' | 'en';

export interface UserPreferences {
  themeMode: ThemeMode;
  accentHex: string;
  weightUnit: WeightUnit;
  language: AppLanguage;
  calorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  waterGoalMl: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  themeMode: 'system',
  accentHex: '#2563EB',
  weightUnit: 'kg',
  language: 'pt-BR',
  calorieGoal: 2400,
  proteinGoal: 160,
  carbsGoal: 260,
  fatGoal: 75,
  waterGoalMl: 3000,
};

export interface AccentPreset {
  name: string;
  hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { name: 'Cobalt', hex: '#2563EB' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Rose', hex: '#E11D48' },
];

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskCategory = 'Personal' | 'Work' | 'College' | 'Fitness' | 'Design';

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  dueDate: string;
  priority: TaskPriority;
  category: TaskCategory;
  completed: boolean;
  createdAtMs: number;
}

export type HabitCategory = 'Health' | 'Study' | 'Focus' | 'Routine';

export interface HabitItem {
  id: string;
  ownerId: string;
  name: string;
  category: HabitCategory;
  targetDaysPerWeek: number;
  completedDates: string[];
  createdAtMs: number;
}

export interface WorkoutExercise {
  name: string;
  muscleGroup: string;
  sets: number;
  reps: number;
  weight: number;
}

export type FitnessSource = 'manual' | 'health_connect';

export interface WorkoutSession {
  id: string;
  ownerId: string;
  title: string;
  date: string;
  durationMin: number;
  caloriesBurned: number;
  source: FitnessSource;
  notes: string;
  exercises: WorkoutExercise[];
  createdAtMs: number;
}

export interface HealthSnapshot {
  id: string;
  ownerId: string;
  date: string;
  steps: number;
  activeCalories: number;
  sleepHours: number;
  restingHr: number;
  waterMl: number;
  source: FitnessSource;
}

export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface MealEntry {
  id: string;
  ownerId: string;
  name: string;
  date: string;
  mealType: MealType;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAtMs: number;
}

export type IdeaKind = 'Idea' | 'Design' | 'Sketch' | 'Palette' | 'Reference';

export interface SketchStroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface IdeaItem {
  id: string;
  ownerId: string;
  title: string;
  kind: IdeaKind;
  body: string;
  swatches: string[];
  sketchStrokes: SketchStroke[];
  pinned: boolean;
  createdAtMs: number;
}

export interface CollegeCourse {
  id: string;
  ownerId: string;
  code: string;
  name: string;
  professor: string;
  schedule: string;
  credits: number;
  semester: string;
  createdAtMs: number;
}

export type AssignmentKind = 'Assignment' | 'Project' | 'Exam' | 'Lab' | 'Presentation';
export type AssignmentStatus = 'not_started' | 'in_progress' | 'ready_to_send' | 'submitted';

export interface CollegeAssignment {
  id: string;
  ownerId: string;
  courseId: string;
  title: string;
  kind: AssignmentKind;
  status: AssignmentStatus;
  dueDate: string;
  submissionNote: string;
  weightPct: number;
  createdAtMs: number;
}

export interface CollegeNote {
  id: string;
  ownerId: string;
  courseId: string;
  title: string;
  lectureDate: string;
  topics: string[];
  content: string;
  createdAtMs: number;
}

export type CalendarEventCategory = 'Personal' | 'College' | 'Fitness' | 'Work' | 'Other';

export interface CalendarEvent {
  id: string;
  ownerId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: CalendarEventCategory;
  location: string;
  notes: string;
  createdAtMs: number;
}

export interface CalendarEventDraft {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: CalendarEventCategory;
  location: string;
  notes: string;
}

export interface PlannerDataBundle {
  preferences: UserPreferences;
  calendarEvents: CalendarEvent[];
  tasks: TaskItem[];
  habits: HabitItem[];
  workouts: WorkoutSession[];
  healthSnapshots: HealthSnapshot[];
  meals: MealEntry[];
  ideas: IdeaItem[];
  courses: CollegeCourse[];
  assignments: CollegeAssignment[];
  notes: CollegeNote[];
}

export const FIELD_LIMITS = {
  eventTitle: 180,
  eventLocation: 160,
  eventNotes: 1500,
  taskTitle: 200,
  taskNotes: 2000,
  habitName: 120,
  workoutTitle: 160,
  workoutNotes: 1500,
  mealName: 160,
  ideaTitle: 180,
  ideaBody: 5000,
  ideaSwatches: 10,
  ideaStrokes: 80,
  courseCode: 24,
  courseName: 160,
  courseProfessor: 120,
  courseSchedule: 160,
  courseSemester: 40,
  assignmentTitle: 200,
  assignmentNote: 500,
  noteTitle: 200,
  noteContent: 15000,
  noteTopics: 12,
} as const;
