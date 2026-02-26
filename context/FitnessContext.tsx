import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import { getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';
import type { Workout, NutritionEntry, BodyMetric, SubjectiveEntry } from '@/lib/types';
import type { SupplementPlan, DailyLog, UserGoals, BodyGoal } from '@shared/schema';

interface FitnessContextValue {
  workouts: Workout[];
  nutrition: NutritionEntry[];
  bodyMetrics: BodyMetric[];
  subjective: SubjectiveEntry[];
  supplementPlans: SupplementPlan[];
  dailyLog: DailyLog | null;
  goals: UserGoals | null;
  isLoading: boolean;
  addWorkout: (w: Workout) => Promise<void>;
  addNutrition: (n: NutritionEntry) => Promise<void>;
  addBodyMetric: (b: BodyMetric) => Promise<void>;
  addSubjective: (s: SubjectiveEntry) => Promise<void>;
  importWorkouts: (w: Workout[]) => Promise<void>;
  importNutrition: (n: NutritionEntry[]) => Promise<void>;
  importBodyMetrics: (b: BodyMetric[]) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  deleteNutrition: (id: string) => Promise<void>;
  deleteBodyMetric: (id: string) => Promise<void>;
  addSupplementPlan: (plan: SupplementPlan) => Promise<void>;
  deleteSupplementPlan: (id: string) => Promise<void>;
  bodyGoals: BodyGoal[];
  addBodyGoal: (goal: BodyGoal) => Promise<void>;
  deleteBodyGoal: (id: string) => Promise<void>;
  saveDailyLog: (log: Partial<DailyLog> & { date: string }) => Promise<void>;
  loadDailyLog: (date: string) => Promise<void>;
  saveGoals: (goals: Partial<UserGoals>) => Promise<void>;
  refreshData: () => Promise<void>;
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

async function apiFetch(path: string, options?: { method?: string; body?: string }) {
  const baseUrl = getApiUrl();
  const url = new URL(path, baseUrl).toString();
  const res = await fetch(url, {
    method: options?.method || 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: options?.body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function FitnessProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [nutrition, setNutrition] = useState<NutritionEntry[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);
  const [subjective, setSubjective] = useState<SubjectiveEntry[]>([]);
  const [supplementPlans, setSupplementPlans] = useState<SupplementPlan[]>([]);
  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [bodyGoals, setBodyGoals] = useState<BodyGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshData = useCallback(async () => {
    try {
      const [w, n, b, sp, g, bg] = await Promise.all([
        apiFetch('/api/workouts').catch(() => []),
        apiFetch('/api/nutrition').catch(() => []),
        apiFetch('/api/body-metrics').catch(() => []),
        apiFetch('/api/supplement-plans').catch(() => []),
        apiFetch('/api/goals').catch(() => null),
        apiFetch('/api/body-goals').catch(() => []),
      ]);
      setWorkouts(w);
      setNutrition(n);
      setBodyMetrics(b);
      setSubjective([]);
      setSupplementPlans(sp);
      setGoals(g);
      setBodyGoals(bg);
      const todayLog = await apiFetch(`/api/daily-logs/${todayStr()}`).catch(() => null);
      setDailyLog(todayLog);
    } catch (err) {
      console.error('Failed to load fitness data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const addWorkout = useCallback(async (w: Workout) => {
    await apiFetch('/api/workouts', {
      method: 'POST',
      body: JSON.stringify(w),
    });
    setWorkouts(prev => {
      const idx = prev.findIndex(x => x.id === w.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = w;
        return copy;
      }
      return [...prev, w];
    });
  }, []);

  const addNutrition = useCallback(async (n: NutritionEntry) => {
    await apiFetch('/api/nutrition', {
      method: 'POST',
      body: JSON.stringify(n),
    });
    setNutrition(prev => {
      const idx = prev.findIndex(x => x.id === n.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = n;
        return copy;
      }
      return [...prev, n];
    });
  }, []);

  const addBodyMetric = useCallback(async (b: BodyMetric) => {
    await apiFetch('/api/body-metrics', {
      method: 'POST',
      body: JSON.stringify(b),
    });
    setBodyMetrics(prev => {
      const idx = prev.findIndex(x => x.id === b.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = b;
        return copy;
      }
      return [...prev, b];
    });
  }, []);

  const addSubjective = useCallback(async (_s: SubjectiveEntry) => {}, []);

  const importWorkouts = useCallback(async (_w: Workout[]) => {
    await refreshData();
  }, [refreshData]);

  const importNutrition = useCallback(async (_n: NutritionEntry[]) => {
    await refreshData();
  }, [refreshData]);

  const importBodyMetrics = useCallback(async (_b: BodyMetric[]) => {
    await refreshData();
  }, [refreshData]);

  const delWorkout = useCallback(async (id: string) => {
    await apiFetch(`/api/workouts/${id}`, { method: 'DELETE' });
    setWorkouts(prev => prev.filter(w => w.id !== id));
  }, []);

  const delNutrition = useCallback(async (id: string) => {
    await apiFetch(`/api/nutrition/${id}`, { method: 'DELETE' });
    setNutrition(prev => prev.filter(n => n.id !== id));
  }, []);

  const delBodyMetric = useCallback(async (id: string) => {
    await apiFetch(`/api/body-metrics/${id}`, { method: 'DELETE' });
    setBodyMetrics(prev => prev.filter(b => b.id !== id));
  }, []);

  const addSupplementPlan = useCallback(async (plan: SupplementPlan) => {
    await apiFetch('/api/supplement-plans', {
      method: 'POST',
      body: JSON.stringify(plan),
    });
    setSupplementPlans(prev => {
      const idx = prev.findIndex(x => x.id === plan.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = plan;
        return copy;
      }
      return [...prev, plan];
    });
  }, []);

  const delSupplementPlan = useCallback(async (id: string) => {
    await apiFetch(`/api/supplement-plans/${id}`, { method: 'DELETE' });
    setSupplementPlans(prev => prev.filter(s => s.id !== id));
  }, []);

  const addBodyGoalFn = useCallback(async (goal: BodyGoal) => {
    await apiFetch('/api/body-goals', {
      method: 'POST',
      body: JSON.stringify(goal),
    });
    setBodyGoals(prev => {
      const idx = prev.findIndex(g => g.id === goal.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = goal;
        return copy;
      }
      return [...prev, goal];
    });
  }, []);

  const delBodyGoal = useCallback(async (id: string) => {
    await apiFetch(`/api/body-goals/${id}`, { method: 'DELETE' });
    setBodyGoals(prev => prev.filter(g => g.id !== id));
  }, []);

  const saveDailyLogFn = useCallback(async (log: Partial<DailyLog> & { date: string }) => {
    const current = dailyLog;
    const merged = {
      id: current?.id || `dl_${log.date}_${Date.now()}`,
      date: log.date,
      supplementsTaken: log.supplementsTaken ?? current?.supplementsTaken ?? [],
      sleepHours: log.sleepHours !== undefined ? log.sleepHours : current?.sleepHours ?? null,
      sleepQuality: log.sleepQuality !== undefined ? log.sleepQuality : current?.sleepQuality ?? null,
      moodScore: log.moodScore !== undefined ? log.moodScore : current?.moodScore ?? null,
      moodNotes: log.moodNotes !== undefined ? log.moodNotes : current?.moodNotes ?? null,
      alcoholDrinks: log.alcoholDrinks !== undefined ? log.alcoholDrinks : current?.alcoholDrinks ?? null,
      alcoholNotes: log.alcoholNotes !== undefined ? log.alcoholNotes : current?.alcoholNotes ?? null,
    };
    await apiFetch('/api/daily-logs', {
      method: 'POST',
      body: JSON.stringify(merged),
    });
    setDailyLog({ ...merged, userId: current?.userId || '' } as DailyLog);
  }, [dailyLog]);

  const loadDailyLogFn = useCallback(async (date: string) => {
    const log = await apiFetch(`/api/daily-logs/${date}`).catch(() => null);
    setDailyLog(log);
  }, []);

  const saveGoalsFn = useCallback(async (g: Partial<UserGoals>) => {
    const current = goals;
    const merged = {
      id: current?.id || `goals_${Date.now()}`,
      calorieTarget: g.calorieTarget !== undefined ? g.calorieTarget : current?.calorieTarget ?? null,
      proteinTarget: g.proteinTarget !== undefined ? g.proteinTarget : current?.proteinTarget ?? null,
      carbsTarget: g.carbsTarget !== undefined ? g.carbsTarget : current?.carbsTarget ?? null,
      fatsTarget: g.fatsTarget !== undefined ? g.fatsTarget : current?.fatsTarget ?? null,
      workoutsPerWeek: g.workoutsPerWeek !== undefined ? g.workoutsPerWeek : current?.workoutsPerWeek ?? null,
      sleepHoursTarget: g.sleepHoursTarget !== undefined ? g.sleepHoursTarget : current?.sleepHoursTarget ?? null,
    };
    await apiFetch('/api/goals', {
      method: 'POST',
      body: JSON.stringify(merged),
    });
    setGoals({ ...merged, userId: current?.userId || '' } as UserGoals);
  }, [goals]);

  const value = useMemo(() => ({
    workouts,
    nutrition,
    bodyMetrics,
    subjective,
    supplementPlans,
    dailyLog,
    goals,
    bodyGoals,
    isLoading,
    addWorkout,
    addNutrition,
    addBodyMetric,
    addSubjective,
    importWorkouts,
    importNutrition,
    importBodyMetrics,
    deleteWorkout: delWorkout,
    deleteNutrition: delNutrition,
    deleteBodyMetric: delBodyMetric,
    addSupplementPlan,
    deleteSupplementPlan: delSupplementPlan,
    addBodyGoal: addBodyGoalFn,
    deleteBodyGoal: delBodyGoal,
    saveDailyLog: saveDailyLogFn,
    loadDailyLog: loadDailyLogFn,
    saveGoals: saveGoalsFn,
    refreshData,
  }), [workouts, nutrition, bodyMetrics, subjective, supplementPlans, dailyLog, goals, bodyGoals, isLoading, addWorkout, addNutrition, addBodyMetric, addSubjective, importWorkouts, importNutrition, importBodyMetrics, delWorkout, delNutrition, delBodyMetric, addSupplementPlan, delSupplementPlan, addBodyGoalFn, delBodyGoal, saveDailyLogFn, loadDailyLogFn, saveGoalsFn, refreshData]);

  return (
    <FitnessContext.Provider value={value}>
      {children}
    </FitnessContext.Provider>
  );
}

export function useFitness() {
  const context = useContext(FitnessContext);
  if (!context) {
    throw new Error('useFitness must be used within a FitnessProvider');
  }
  return context;
}
