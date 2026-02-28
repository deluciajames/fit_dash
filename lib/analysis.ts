import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, differenceInDays, parseISO, isWithinInterval, startOfMonth, endOfMonth, eachWeekOfInterval } from 'date-fns';
import type { Workout, NutritionEntry, BodyMetric, DailyData, TimelineEvent, WorkoutSet } from './types';

export function getToday(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function buildDailyData(
  workouts: Workout[],
  nutrition: NutritionEntry[],
  bodyMetrics: BodyMetric[],
): Map<string, DailyData> {
  const map = new Map<string, DailyData>();

  const getOrCreate = (date: string): DailyData => {
    if (!map.has(date)) {
      map.set(date, { date, workouts: [], dataQuality: 0 });
    }
    return map.get(date)!;
  };

  for (const w of workouts) {
    getOrCreate(w.date).workouts.push(w);
  }
  for (const n of nutrition) {
    getOrCreate(n.date).nutrition = n;
  }
  for (const b of bodyMetrics) {
    getOrCreate(b.date).bodyMetric = b;
  }

  for (const [, day] of map) {
    let tracked = 0;
    let total = 3;
    if (day.workouts.length > 0) tracked++;
    if (day.nutrition) tracked++;
    if (day.bodyMetric) tracked++;
    day.dataQuality = Math.round((tracked / total) * 100);
  }

  return map;
}

export function buildTimeline(
  workouts: Workout[],
  nutrition: NutritionEntry[],
  bodyMetrics: BodyMetric[],
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  for (const w of workouts) {
    const totalSets = w.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
    const muscleGroups = [...new Set(w.exercises.map(e => e.muscleGroup))];
    events.push({
      id: w.id,
      date: w.date,
      type: 'workout',
      title: `${w.exercises.length} exercises`,
      subtitle: `${totalSets} sets - ${muscleGroups.join(', ')}`,
      source: w.source,
      data: w,
    });
  }

  for (const n of nutrition) {
    events.push({
      id: n.id,
      date: n.date,
      type: 'nutrition',
      title: `${n.calories} cal`,
      subtitle: `P: ${n.protein}g  C: ${n.carbs}g  F: ${n.fats}g`,
      source: n.source,
      data: n,
    });
  }

  for (const b of bodyMetrics) {
    const parts: string[] = [];
    if (b.weight) parts.push(`${b.weight} lbs`);
    if (b.bodyFat) parts.push(`${b.bodyFat}% BF`);
    events.push({
      id: b.id,
      date: b.date,
      type: 'body',
      title: parts.join(' / ') || 'Measurements',
      subtitle: b.source === 'manual' ? 'Manual entry' : b.source,
      source: b.source,
      data: b,
    });
  }

  events.sort((a, b) => b.date.localeCompare(a.date));
  return events;
}

export function calculateStreak(workouts: Workout[]): { current: number; longest: number } {
  if (workouts.length === 0) return { current: 0, longest: 0 };

  const workoutDates = new Set(workouts.map(w => w.date));
  const sortedDates = Array.from(workoutDates).sort().reverse();
  const today = getToday();

  let current = 0;
  let checkDate = today;
  for (let i = 0; i < 365; i++) {
    if (workoutDates.has(checkDate)) {
      current++;
    } else if (i > 0) {
      break;
    }
    checkDate = format(subDays(new Date(checkDate + 'T12:00:00'), 1), 'yyyy-MM-dd');
  }

  let longest = 0;
  let streak = 0;
  const allSorted = Array.from(workoutDates).sort();
  for (let i = 0; i < allSorted.length; i++) {
    if (i === 0) {
      streak = 1;
    } else {
      const diff = differenceInDays(parseISO(allSorted[i]), parseISO(allSorted[i - 1]));
      if (diff === 1) {
        streak++;
      } else {
        streak = 1;
      }
    }
    longest = Math.max(longest, streak);
  }

  return { current, longest };
}

export function weeklyWorkoutFrequency(workouts: Workout[], weeks: number = 12): { week: string; count: number; status: string }[] {
  const result: { week: string; count: number; status: string }[] = [];
  const now = new Date();

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = startOfWeek(subDays(now, i * 7), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(subDays(now, i * 7), { weekStartsOn: 1 });
    const weekLabel = format(weekStart, 'MMM d');

    const count = workouts.filter(w => {
      const d = parseISO(w.date);
      return isWithinInterval(d, { start: weekStart, end: weekEnd });
    }).length;

    let status = 'OFF';
    if (count >= 3) status = 'ON';
    else if (count >= 1) status = 'INCONSISTENT';

    result.push({ week: weekLabel, count, status });
  }

  return result;
}

export function consistencyMetrics(
  workouts: Workout[],
  nutrition: NutritionEntry[],
  bodyMetrics: BodyMetric[],
  days: number = 30,
): { workoutPct: number; nutritionPct: number; weightPct: number } {
  const now = new Date();
  const start = subDays(now, days);
  const interval = eachDayOfInterval({ start, end: now });
  const totalDays = interval.length;

  const workoutDates = new Set(workouts.map(w => w.date));
  const nutritionDates = new Set(nutrition.map(n => n.date));
  const bodyDates = new Set(bodyMetrics.filter(b => b.weight).map(b => b.date));

  let wCount = 0, nCount = 0, bCount = 0;
  for (const day of interval) {
    const dateStr = format(day, 'yyyy-MM-dd');
    if (workoutDates.has(dateStr)) wCount++;
    if (nutritionDates.has(dateStr)) nCount++;
    if (bodyDates.has(dateStr)) bCount++;
  }

  return {
    workoutPct: Math.round((wCount / totalDays) * 100),
    nutritionPct: Math.round((nCount / totalDays) * 100),
    weightPct: Math.round((bCount / totalDays) * 100),
  };
}

export function heatmapData(workouts: Workout[], weeks: number = 20): { date: string; count: number }[] {
  const now = new Date();
  const start = subDays(now, weeks * 7);
  const days = eachDayOfInterval({ start, end: now });

  const countMap = new Map<string, number>();
  for (const w of workouts) {
    countMap.set(w.date, (countMap.get(w.date) || 0) + 1);
  }

  return days.map(d => ({
    date: format(d, 'yyyy-MM-dd'),
    count: countMap.get(format(d, 'yyyy-MM-dd')) || 0,
  }));
}

export function weightTrend(bodyMetrics: BodyMetric[]): { date: string; weight: number }[] {
  return bodyMetrics
    .filter(b => b.weight != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(b => ({ date: b.date, weight: b.weight! }));
}

export function bodyFatTrend(bodyMetrics: BodyMetric[]): { date: string; bodyFat: number; source: string }[] {
  return bodyMetrics
    .filter(b => b.bodyFat != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(b => ({ date: b.date, bodyFat: b.bodyFat!, source: b.source }));
}

export function leanMassTrend(bodyMetrics: BodyMetric[]): { date: string; leanMass: number }[] {
  return bodyMetrics
    .filter(b => b.weight != null && b.bodyFat != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(b => ({ date: b.date, leanMass: Math.round(b.weight! * (1 - b.bodyFat! / 100) * 10) / 10 }));
}

export function rateOfChange(data: { date: string; weight: number }[]): { weekly: number; monthly: number } | null {
  if (data.length < 2) return null;
  const recent = data.slice(-7);
  const monthly = data.slice(-30);

  const weeklyChange = recent.length >= 2 ? recent[recent.length - 1].weight - recent[0].weight : 0;
  const monthlyChange = monthly.length >= 2 ? monthly[monthly.length - 1].weight - monthly[0].weight : 0;

  return {
    weekly: Math.round(weeklyChange * 10) / 10,
    monthly: Math.round(monthlyChange * 10) / 10,
  };
}

export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export function exerciseProgression(
  workouts: Workout[],
  exerciseName: string,
): { date: string; maxWeight: number; maxReps: number; e1rm: number; totalVolume: number }[] {
  const sorted = [...workouts].sort((a, b) => a.date.localeCompare(b.date));
  const result: { date: string; maxWeight: number; maxReps: number; e1rm: number; totalVolume: number }[] = [];

  for (const w of sorted) {
    for (const ex of w.exercises) {
      if (ex.name.toLowerCase() === exerciseName.toLowerCase()) {
        let maxWeight = 0;
        let maxReps = 0;
        let bestE1rm = 0;
        let totalVolume = 0;

        for (const s of ex.sets) {
          if (!s.isWarmup) {
            totalVolume += s.weight * s.reps;
            if (s.weight > maxWeight) {
              maxWeight = s.weight;
              maxReps = s.reps;
            }
            const e1rm = estimateOneRepMax(s.weight, s.reps);
            if (e1rm > bestE1rm) bestE1rm = e1rm;
          }
        }

        if (maxWeight > 0) {
          result.push({ date: w.date, maxWeight, maxReps, e1rm: bestE1rm, totalVolume });
        }
      }
    }
  }

  return result;
}

export function allExerciseNames(workouts: Workout[]): string[] {
  const names = new Set<string>();
  for (const w of workouts) {
    for (const ex of w.exercises) {
      names.add(ex.name);
    }
  }
  return Array.from(names).sort();
}

export function volumeByMuscleGroup(workouts: Workout[], days: number = 7): Map<string, number> {
  const now = new Date();
  const start = subDays(now, days);
  const map = new Map<string, number>();

  for (const w of workouts) {
    const d = parseISO(w.date);
    if (d >= start && d <= now) {
      for (const ex of w.exercises) {
        const current = map.get(ex.muscleGroup) || 0;
        map.set(ex.muscleGroup, current + ex.sets.filter(s => !s.isWarmup).length);
      }
    }
  }

  return map;
}

export function repRangeDistribution(workouts: Workout[], days: number = 30): { strength: number; hypertrophy: number; endurance: number } {
  const now = new Date();
  const start = subDays(now, days);
  let strength = 0, hypertrophy = 0, endurance = 0;

  for (const w of workouts) {
    const d = parseISO(w.date);
    if (d >= start && d <= now) {
      for (const ex of w.exercises) {
        for (const s of ex.sets) {
          if (s.isWarmup) continue;
          if (s.reps <= 5) strength++;
          else if (s.reps <= 12) hypertrophy++;
          else endurance++;
        }
      }
    }
  }

  return { strength, hypertrophy, endurance };
}

export function nutritionAverages(
  nutrition: NutritionEntry[],
  days: number = 7,
): { avgCalories: number; avgProtein: number; avgCarbs: number; avgFats: number; daysLogged: number } {
  const now = new Date();
  const start = subDays(now, days);

  const recent = nutrition.filter(n => {
    const d = parseISO(n.date);
    return d >= start && d <= now;
  });

  if (recent.length === 0) {
    return { avgCalories: 0, avgProtein: 0, avgCarbs: 0, avgFats: 0, daysLogged: 0 };
  }

  return {
    avgCalories: Math.round(recent.reduce((s, n) => s + n.calories, 0) / recent.length),
    avgProtein: Math.round(recent.reduce((s, n) => s + n.protein, 0) / recent.length),
    avgCarbs: Math.round(recent.reduce((s, n) => s + n.carbs, 0) / recent.length),
    avgFats: Math.round(recent.reduce((s, n) => s + n.fats, 0) / recent.length),
    daysLogged: recent.length,
  };
}

export function correlationData(
  workouts: Workout[],
  nutrition: NutritionEntry[],
  weeks: number = 12,
): { week: string; workoutCount: number; avgCalories: number; avgProtein: number; meetsTraining: boolean; meetsNutrition: boolean }[] {
  const now = new Date();
  const result: { week: string; workoutCount: number; avgCalories: number; avgProtein: number; meetsTraining: boolean; meetsNutrition: boolean }[] = [];

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = startOfWeek(subDays(now, i * 7), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(subDays(now, i * 7), { weekStartsOn: 1 });
    const label = format(weekStart, 'MMM d');

    const weekWorkouts = workouts.filter(w => {
      const d = parseISO(w.date);
      return isWithinInterval(d, { start: weekStart, end: weekEnd });
    });

    const weekNutrition = nutrition.filter(n => {
      const d = parseISO(n.date);
      return isWithinInterval(d, { start: weekStart, end: weekEnd });
    });

    const avgCal = weekNutrition.length > 0
      ? Math.round(weekNutrition.reduce((s, n) => s + n.calories, 0) / weekNutrition.length)
      : 0;
    const avgPro = weekNutrition.length > 0
      ? Math.round(weekNutrition.reduce((s, n) => s + n.protein, 0) / weekNutrition.length)
      : 0;

    result.push({
      week: label,
      workoutCount: weekWorkouts.length,
      avgCalories: avgCal,
      avgProtein: avgPro,
      meetsTraining: weekWorkouts.length >= 3,
      meetsNutrition: avgCal >= 2000 && avgPro >= 150,
    });
  }

  return result;
}
