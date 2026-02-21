import * as Crypto from 'expo-crypto';
import type { Workout, NutritionEntry, WorkoutExercise, WorkoutSet, DataSource } from './types';

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split('\n').filter(l => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());
  const rows = lines.slice(1).map(l => parseCSVLine(l));

  return { headers, rows };
}

export function parseFitNotes(text: string): Workout[] {
  const { headers, rows } = parseCSV(text);

  const dateIdx = headers.findIndex(h => h.includes('date'));
  const exerciseIdx = headers.findIndex(h => h.includes('exercise'));
  const categoryIdx = headers.findIndex(h => h.includes('category'));
  const weightIdx = headers.findIndex(h => h.includes('weight'));
  const repsIdx = headers.findIndex(h => h.includes('reps'));

  if (dateIdx < 0 || exerciseIdx < 0) return [];

  const workoutMap = new Map<string, WorkoutExercise[]>();

  for (const row of rows) {
    const date = row[dateIdx]?.trim();
    const exercise = row[exerciseIdx]?.trim();
    if (!date || !exercise) continue;

    const normalizedDate = normalizeDate(date);
    if (!normalizedDate) continue;

    if (!workoutMap.has(normalizedDate)) {
      workoutMap.set(normalizedDate, []);
    }

    const exercises = workoutMap.get(normalizedDate)!;
    let ex = exercises.find(e => e.name === exercise);
    if (!ex) {
      ex = {
        name: exercise,
        muscleGroup: row[categoryIdx]?.trim() || 'Other',
        sets: [],
      };
      exercises.push(ex);
    }

    const weight = parseFloat(row[weightIdx] || '0') || 0;
    const reps = parseInt(row[repsIdx] || '0') || 0;

    if (reps > 0) {
      ex.sets.push({ weight, reps });
    }
  }

  return Array.from(workoutMap.entries()).map(([date, exercises]) => ({
    id: Crypto.randomUUID(),
    date,
    exercises,
    source: 'fitnotes' as DataSource,
  }));
}

export function parseHevy(text: string): Workout[] {
  const { headers, rows } = parseCSV(text);

  const dateIdx = headers.findIndex(h => h.includes('date') || h.includes('start'));
  const exerciseIdx = headers.findIndex(h => h.includes('exercise') || h.includes('title'));
  const weightIdx = headers.findIndex(h => h.includes('weight'));
  const repsIdx = headers.findIndex(h => h.includes('reps'));
  const rpeIdx = headers.findIndex(h => h.includes('rpe'));

  if (dateIdx < 0 || exerciseIdx < 0) return [];

  const workoutMap = new Map<string, WorkoutExercise[]>();

  for (const row of rows) {
    const rawDate = row[dateIdx]?.trim();
    const exercise = row[exerciseIdx]?.trim();
    if (!rawDate || !exercise) continue;

    const normalizedDate = normalizeDate(rawDate.split(' ')[0] || rawDate);
    if (!normalizedDate) continue;

    if (!workoutMap.has(normalizedDate)) {
      workoutMap.set(normalizedDate, []);
    }

    const exercises = workoutMap.get(normalizedDate)!;
    let ex = exercises.find(e => e.name === exercise);
    if (!ex) {
      ex = { name: exercise, muscleGroup: 'Other', sets: [] };
      exercises.push(ex);
    }

    const weight = parseFloat(row[weightIdx] || '0') || 0;
    const reps = parseInt(row[repsIdx] || '0') || 0;
    const rpe = rpeIdx >= 0 ? parseFloat(row[rpeIdx] || '0') || undefined : undefined;

    if (reps > 0) {
      ex.sets.push({ weight, reps, rpe });
    }
  }

  return Array.from(workoutMap.entries()).map(([date, exercises]) => ({
    id: Crypto.randomUUID(),
    date,
    exercises,
    source: 'hevy' as DataSource,
  }));
}

export function parseMFP(text: string): NutritionEntry[] {
  const { headers, rows } = parseCSV(text);

  const dateIdx = headers.findIndex(h => h.includes('date'));
  const calIdx = headers.findIndex(h => h.includes('calorie') || h.includes('energy'));
  const proIdx = headers.findIndex(h => h.includes('protein'));
  const carbIdx = headers.findIndex(h => h.includes('carb'));
  const fatIdx = headers.findIndex(h => h.includes('fat'));

  if (dateIdx < 0 || calIdx < 0) return [];

  return rows
    .map(row => {
      const date = normalizeDate(row[dateIdx]?.trim() || '');
      if (!date) return null;

      return {
        id: Crypto.randomUUID(),
        date,
        calories: parseInt(row[calIdx] || '0') || 0,
        protein: parseInt(row[proIdx] || '0') || 0,
        carbs: parseInt(row[carbIdx] || '0') || 0,
        fats: parseInt(row[fatIdx] || '0') || 0,
        source: 'myfitnesspal' as DataSource,
      };
    })
    .filter((e): e is NutritionEntry => e !== null);
}

function normalizeDate(dateStr: string): string | null {
  if (!dateStr) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

  const parts = dateStr.split(/[\/\-\.]/);
  if (parts.length === 3) {
    let year = parts.find(p => p.length === 4);
    if (year) {
      const rest = parts.filter(p => p !== year);
      const month = rest[0]?.padStart(2, '0');
      const day = rest[1]?.padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    const [a, b, c] = parts;
    if (parseInt(a) > 12) {
      return `20${c?.padStart(2, '0')}-${b?.padStart(2, '0')}-${a?.padStart(2, '0')}`;
    }
    return `20${c?.padStart(2, '0')}-${a?.padStart(2, '0')}-${b?.padStart(2, '0')}`;
  }

  return null;
}

export function detectFormat(text: string): 'fitnotes' | 'hevy' | 'mfp' | 'unknown' {
  const lower = text.toLowerCase();
  const firstLine = lower.split('\n')[0] || '';

  if (firstLine.includes('fitnotes') || (firstLine.includes('category') && firstLine.includes('exercise'))) {
    return 'fitnotes';
  }
  if (firstLine.includes('hevy') || firstLine.includes('workout_name') || firstLine.includes('title')) {
    return 'hevy';
  }
  if (firstLine.includes('myfitnesspal') || firstLine.includes('meal') || (firstLine.includes('calorie') && firstLine.includes('protein'))) {
    return 'mfp';
  }
  if (firstLine.includes('exercise') && firstLine.includes('weight') && firstLine.includes('reps')) {
    return 'fitnotes';
  }
  if (firstLine.includes('calorie') || firstLine.includes('protein')) {
    return 'mfp';
  }

  return 'unknown';
}
