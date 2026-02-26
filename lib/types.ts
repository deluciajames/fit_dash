export type DataSource = 'manual' | 'fitnotes' | 'hevy' | 'myfitnesspal' | 'macrofactor' | 'samsung_health' | 'google_fit' | 'zozofit';

export interface WorkoutSet {
  reps: number;
  weight: number;
  rpe?: number;
  isWarmup?: boolean;
}

export interface WorkoutExercise {
  name: string;
  muscleGroup: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  date: string;
  exercises: WorkoutExercise[];
  duration?: number;
  notes?: string;
  source: DataSource;
}

export interface NutritionEntry {
  id: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  notes?: string;
  source: DataSource;
}

export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  upperWaist?: number;
  lowerWaist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftForearm?: number;
  rightForearm?: number;
  leftThigh?: number;
  rightThigh?: number;
}

export interface BodyMetric {
  id: string;
  date: string;
  weight?: number;
  bodyFat?: number;
  measurements?: BodyMeasurements;
  source: DataSource;
}

export interface SubjectiveEntry {
  id: string;
  date: string;
  energy?: number;
  stress?: number;
  sleepHours?: number;
  sleepQuality?: number;
  trainingFeel?: number;
}

export interface DailyData {
  date: string;
  workouts: Workout[];
  nutrition?: NutritionEntry;
  bodyMetric?: BodyMetric;
  subjective?: SubjectiveEntry;
  dataQuality: number;
}

export type TimelineEventType = 'workout' | 'nutrition' | 'body' | 'subjective';

export interface TimelineEvent {
  id: string;
  date: string;
  type: TimelineEventType;
  title: string;
  subtitle: string;
  source: DataSource;
  data: Workout | NutritionEntry | BodyMetric | SubjectiveEntry;
}

export const MUSCLE_GROUPS = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
  'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Calves',
  'Abs', 'Traps', 'Lats', 'Other',
] as const;

export type MuscleGroup = typeof MUSCLE_GROUPS[number];

export const SOURCE_LABELS: Record<DataSource, string> = {
  manual: 'Manual',
  fitnotes: 'FitNotes',
  hevy: 'Hevy',
  myfitnesspal: 'MyFitnessPal',
  macrofactor: 'MacroFactor',
  samsung_health: 'Samsung Health',
  google_fit: 'Google Fit',
  zozofit: 'Zozofit',
};
