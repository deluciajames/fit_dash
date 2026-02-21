import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Workout, NutritionEntry, BodyMetric, SubjectiveEntry } from './types';

const KEYS = {
  workouts: '@fitpulse_workouts',
  nutrition: '@fitpulse_nutrition',
  bodyMetrics: '@fitpulse_body_metrics',
  subjective: '@fitpulse_subjective',
  settings: '@fitpulse_settings',
};

async function getJSON<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  return JSON.parse(raw);
}

async function setJSON<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export async function getWorkouts(): Promise<Workout[]> {
  return getJSON<Workout>(KEYS.workouts);
}

export async function saveWorkout(workout: Workout): Promise<void> {
  const existing = await getWorkouts();
  const idx = existing.findIndex(w => w.id === workout.id);
  if (idx >= 0) {
    existing[idx] = workout;
  } else {
    existing.push(workout);
  }
  await setJSON(KEYS.workouts, existing);
}

export async function deleteWorkout(id: string): Promise<void> {
  const existing = await getWorkouts();
  await setJSON(KEYS.workouts, existing.filter(w => w.id !== id));
}

export async function saveWorkouts(workouts: Workout[]): Promise<void> {
  const existing = await getWorkouts();
  const merged = [...existing];
  for (const w of workouts) {
    const idx = merged.findIndex(e => e.id === w.id);
    if (idx >= 0) merged[idx] = w;
    else merged.push(w);
  }
  await setJSON(KEYS.workouts, merged);
}

export async function getNutrition(): Promise<NutritionEntry[]> {
  return getJSON<NutritionEntry>(KEYS.nutrition);
}

export async function saveNutritionEntry(entry: NutritionEntry): Promise<void> {
  const existing = await getNutrition();
  const idx = existing.findIndex(n => n.id === entry.id);
  if (idx >= 0) {
    existing[idx] = entry;
  } else {
    existing.push(entry);
  }
  await setJSON(KEYS.nutrition, existing);
}

export async function deleteNutritionEntry(id: string): Promise<void> {
  const existing = await getNutrition();
  await setJSON(KEYS.nutrition, existing.filter(n => n.id !== id));
}

export async function saveNutritionEntries(entries: NutritionEntry[]): Promise<void> {
  const existing = await getNutrition();
  const merged = [...existing];
  for (const e of entries) {
    const idx = merged.findIndex(n => n.id === e.id);
    if (idx >= 0) merged[idx] = e;
    else merged.push(e);
  }
  await setJSON(KEYS.nutrition, merged);
}

export async function getBodyMetrics(): Promise<BodyMetric[]> {
  return getJSON<BodyMetric>(KEYS.bodyMetrics);
}

export async function saveBodyMetric(metric: BodyMetric): Promise<void> {
  const existing = await getBodyMetrics();
  const idx = existing.findIndex(b => b.id === metric.id);
  if (idx >= 0) {
    existing[idx] = metric;
  } else {
    existing.push(metric);
  }
  await setJSON(KEYS.bodyMetrics, existing);
}

export async function deleteBodyMetric(id: string): Promise<void> {
  const existing = await getBodyMetrics();
  await setJSON(KEYS.bodyMetrics, existing.filter(b => b.id !== id));
}

export async function saveBodyMetrics(metrics: BodyMetric[]): Promise<void> {
  const existing = await getBodyMetrics();
  const merged = [...existing];
  for (const m of metrics) {
    const idx = merged.findIndex(b => b.id === m.id);
    if (idx >= 0) merged[idx] = m;
    else merged.push(m);
  }
  await setJSON(KEYS.bodyMetrics, merged);
}

export async function getSubjective(): Promise<SubjectiveEntry[]> {
  return getJSON<SubjectiveEntry>(KEYS.subjective);
}

export async function saveSubjectiveEntry(entry: SubjectiveEntry): Promise<void> {
  const existing = await getSubjective();
  const idx = existing.findIndex(s => s.id === entry.id);
  if (idx >= 0) {
    existing[idx] = entry;
  } else {
    existing.push(entry);
  }
  await setJSON(KEYS.subjective, existing);
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
