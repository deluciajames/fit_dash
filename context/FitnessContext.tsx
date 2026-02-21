import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import * as storage from '@/lib/storage';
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

export function FitnessProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [nutrition, setNutrition] = useState<NutritionEntry[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);
  const [subjective, setSubjective] = useState<SubjectiveEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshData = useCallback(async () => {
    const [w, n, b, s] = await Promise.all([
      storage.getWorkouts(),
      storage.getNutrition(),
      storage.getBodyMetrics(),
      storage.getSubjective(),
    ]);
    setWorkouts(w);
    setNutrition(n);
    setBodyMetrics(b);
    setSubjective(s);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const addWorkout = useCallback(async (w: Workout) => {
    await storage.saveWorkout(w);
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
    await storage.saveNutritionEntry(n);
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
    await storage.saveBodyMetric(b);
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

  const addSubjective = useCallback(async (s: SubjectiveEntry) => {
    await storage.saveSubjectiveEntry(s);
    setSubjective(prev => {
      const idx = prev.findIndex(x => x.id === s.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = s;
        return copy;
      }
      return [...prev, s];
    });
  }, []);

  const importWorkouts = useCallback(async (w: Workout[]) => {
    await storage.saveWorkouts(w);
    await refreshData();
  }, [refreshData]);

  const importNutrition = useCallback(async (n: NutritionEntry[]) => {
    await storage.saveNutritionEntries(n);
    await refreshData();
  }, [refreshData]);

  const importBodyMetrics = useCallback(async (b: BodyMetric[]) => {
    await storage.saveBodyMetrics(b);
    await refreshData();
  }, [refreshData]);

  const delWorkout = useCallback(async (id: string) => {
    await storage.deleteWorkout(id);
    setWorkouts(prev => prev.filter(w => w.id !== id));
  }, []);

  const delNutrition = useCallback(async (id: string) => {
    await storage.deleteNutritionEntry(id);
    setNutrition(prev => prev.filter(n => n.id !== id));
  }, []);

  const delBodyMetric = useCallback(async (id: string) => {
    await storage.deleteBodyMetric(id);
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
