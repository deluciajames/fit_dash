import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import { getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';
import type { Workout, NutritionEntry, BodyMetric, SubjectiveEntry } from '@/lib/types';

interface FitnessContextValue {
  workouts: Workout[];
  nutrition: NutritionEntry[];
  bodyMetrics: BodyMetric[];
  subjective: SubjectiveEntry[];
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

export function FitnessProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [nutrition, setNutrition] = useState<NutritionEntry[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);
  const [subjective, setSubjective] = useState<SubjectiveEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshData = useCallback(async () => {
    try {
      const [w, n, b] = await Promise.all([
        apiFetch('/api/workouts').catch(() => []),
        apiFetch('/api/nutrition').catch(() => []),
        apiFetch('/api/body-metrics').catch(() => []),
      ]);
      setWorkouts(w);
      setNutrition(n);
      setBodyMetrics(b);
      setSubjective([]);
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

  const addSubjective = useCallback(async (_s: SubjectiveEntry) => {
    // subjective entries not stored server-side yet
  }, []);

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

  const value = useMemo(() => ({
    workouts,
    nutrition,
    bodyMetrics,
    subjective,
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
    refreshData,
  }), [workouts, nutrition, bodyMetrics, subjective, isLoading, addWorkout, addNutrition, addBodyMetric, addSubjective, importWorkouts, importNutrition, importBodyMetrics, delWorkout, delNutrition, delBodyMetric, refreshData]);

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
