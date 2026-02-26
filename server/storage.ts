import { eq, and } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  workouts,
  nutritionEntries,
  bodyMetrics,
  supplementPlans,
  dailyLogs,
  userGoals,
  bodyGoals,
  type User,
  type InsertUser,
} from "@shared/schema";
import { scryptSync, randomBytes, timingSafeEqual } from "crypto";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  const testHash = scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(testHash, "hex"));
}

export async function createUser(data: InsertUser): Promise<User> {
  const hashed = hashPassword(data.password);
  const [user] = await db
    .insert(users)
    .values({ username: data.username, password: hashed })
    .returning();
  return user;
}

export async function getUserByUsername(username: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.username, username));
  return user;
}

export async function getUserById(id: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user;
}

export async function authenticateUser(username: string, password: string): Promise<User | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;
  if (!verifyPassword(password, user.password)) return null;
  return user;
}

export async function getWorkouts(userId: string) {
  return db.select().from(workouts).where(eq(workouts.userId, userId));
}

export async function saveWorkout(userId: string, workout: any) {
  const existing = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, workout.id), eq(workouts.userId, userId)));

  if (existing.length > 0) {
    await db
      .update(workouts)
      .set({
        date: workout.date,
        exercises: workout.exercises,
        duration: workout.duration,
        notes: workout.notes,
        source: workout.source,
      })
      .where(eq(workouts.id, workout.id));
  } else {
    await db.insert(workouts).values({
      id: workout.id,
      userId,
      date: workout.date,
      exercises: workout.exercises,
      duration: workout.duration || null,
      notes: workout.notes || null,
      source: workout.source || "manual",
    });
  }
}

export async function deleteWorkout(userId: string, id: string) {
  await db.delete(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId)));
}

export async function bulkInsertWorkouts(userId: string, items: any[]) {
  if (items.length === 0) return;
  const batchSize = 100;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize).map((w) => ({
      id: w.id,
      userId,
      date: w.date,
      exercises: w.exercises,
      duration: w.duration || null,
      notes: w.notes || null,
      source: w.source || "manual",
    }));
    await db.insert(workouts).values(batch).onConflictDoNothing();
  }
}

export async function getNutrition(userId: string) {
  return db.select().from(nutritionEntries).where(eq(nutritionEntries.userId, userId));
}

export async function saveNutritionEntry(userId: string, entry: any) {
  const existing = await db
    .select()
    .from(nutritionEntries)
    .where(and(eq(nutritionEntries.id, entry.id), eq(nutritionEntries.userId, userId)));

  if (existing.length > 0) {
    await db
      .update(nutritionEntries)
      .set({
        date: entry.date,
        calories: entry.calories,
        protein: entry.protein,
        carbs: entry.carbs,
        fats: entry.fats,
        notes: entry.notes,
        source: entry.source,
      })
      .where(eq(nutritionEntries.id, entry.id));
  } else {
    await db.insert(nutritionEntries).values({
      id: entry.id,
      userId,
      date: entry.date,
      calories: entry.calories,
      protein: entry.protein || 0,
      carbs: entry.carbs || 0,
      fats: entry.fats || 0,
      notes: entry.notes || null,
      source: entry.source || "manual",
    });
  }
}

export async function deleteNutritionEntry(userId: string, id: string) {
  await db.delete(nutritionEntries).where(and(eq(nutritionEntries.id, id), eq(nutritionEntries.userId, userId)));
}

export async function bulkInsertNutrition(userId: string, items: any[]) {
  if (items.length === 0) return;
  const batchSize = 100;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize).map((n) => ({
      id: n.id,
      userId,
      date: n.date,
      calories: n.calories,
      protein: n.protein || 0,
      carbs: n.carbs || 0,
      fats: n.fats || 0,
      notes: n.notes || null,
      source: n.source || "manual",
    }));
    await db.insert(nutritionEntries).values(batch).onConflictDoNothing();
  }
}

export async function getBodyMetrics(userId: string) {
  return db.select().from(bodyMetrics).where(eq(bodyMetrics.userId, userId));
}

export async function saveBodyMetric(userId: string, metric: any) {
  const existing = await db
    .select()
    .from(bodyMetrics)
    .where(and(eq(bodyMetrics.id, metric.id), eq(bodyMetrics.userId, userId)));

  if (existing.length > 0) {
    await db
      .update(bodyMetrics)
      .set({
        date: metric.date,
        weight: metric.weight,
        bodyFat: metric.bodyFat,
        measurements: metric.measurements,
        source: metric.source,
      })
      .where(eq(bodyMetrics.id, metric.id));
  } else {
    await db.insert(bodyMetrics).values({
      id: metric.id,
      userId,
      date: metric.date,
      weight: metric.weight || null,
      bodyFat: metric.bodyFat || null,
      measurements: metric.measurements || null,
      source: metric.source || "manual",
    });
  }
}

export async function deleteBodyMetric(userId: string, id: string) {
  await db.delete(bodyMetrics).where(and(eq(bodyMetrics.id, id), eq(bodyMetrics.userId, userId)));
}

export async function bulkInsertBodyMetrics(userId: string, items: any[]) {
  if (items.length === 0) return;
  const batchSize = 100;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize).map((b) => ({
      id: b.id,
      userId,
      date: b.date,
      weight: b.weight || null,
      bodyFat: b.bodyFat || null,
      measurements: b.measurements || null,
      source: b.source || "manual",
    }));
    await db.insert(bodyMetrics).values(batch).onConflictDoNothing();
  }
}

export async function clearUserData(userId: string) {
  await db.delete(workouts).where(eq(workouts.userId, userId));
  await db.delete(nutritionEntries).where(eq(nutritionEntries.userId, userId));
  await db.delete(bodyMetrics).where(eq(bodyMetrics.userId, userId));
}

export async function getSupplementPlans(userId: string) {
  return db.select().from(supplementPlans).where(eq(supplementPlans.userId, userId));
}

export async function saveSupplementPlan(userId: string, plan: any) {
  const existing = await db
    .select()
    .from(supplementPlans)
    .where(and(eq(supplementPlans.id, plan.id), eq(supplementPlans.userId, userId)));

  if (existing.length > 0) {
    await db
      .update(supplementPlans)
      .set({ name: plan.name, dosage: plan.dosage, amount: plan.amount ?? null, unit: plan.unit ?? null, active: plan.active ?? true })
      .where(eq(supplementPlans.id, plan.id));
  } else {
    await db.insert(supplementPlans).values({
      id: plan.id,
      userId,
      name: plan.name,
      dosage: plan.dosage || null,
      amount: plan.amount ?? null,
      unit: plan.unit ?? null,
      active: plan.active ?? true,
    });
  }
}

export async function deleteSupplementPlan(userId: string, id: string) {
  await db.delete(supplementPlans).where(and(eq(supplementPlans.id, id), eq(supplementPlans.userId, userId)));
}

export async function getDailyLog(userId: string, date: string) {
  const [log] = await db
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.date, date)));
  return log || null;
}

export async function getDailyLogs(userId: string) {
  return db.select().from(dailyLogs).where(eq(dailyLogs.userId, userId));
}

export async function saveDailyLog(userId: string, log: any) {
  const existing = await db
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.date, log.date)));

  if (existing.length > 0) {
    await db
      .update(dailyLogs)
      .set({
        supplementsTaken: log.supplementsTaken ?? [],
        sleepHours: log.sleepHours ?? null,
        sleepQuality: log.sleepQuality ?? null,
        moodScore: log.moodScore ?? null,
        moodNotes: log.moodNotes ?? null,
        alcoholDrinks: log.alcoholDrinks ?? null,
        alcoholNotes: log.alcoholNotes ?? null,
      })
      .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.date, log.date)));
    return existing[0];
  } else {
    const [created] = await db
      .insert(dailyLogs)
      .values({
        id: log.id,
        userId,
        date: log.date,
        supplementsTaken: log.supplementsTaken ?? [],
        sleepHours: log.sleepHours ?? null,
        sleepQuality: log.sleepQuality ?? null,
        moodScore: log.moodScore ?? null,
        moodNotes: log.moodNotes ?? null,
        alcoholDrinks: log.alcoholDrinks ?? null,
        alcoholNotes: log.alcoholNotes ?? null,
      })
      .returning();
    return created;
  }
}

export async function getUserGoals(userId: string) {
  const [goals] = await db.select().from(userGoals).where(eq(userGoals.userId, userId));
  return goals || null;
}

export async function saveUserGoals(userId: string, goals: any) {
  const existing = await db.select().from(userGoals).where(eq(userGoals.userId, userId));

  if (existing.length > 0) {
    await db
      .update(userGoals)
      .set({
        calorieTarget: goals.calorieTarget ?? null,
        proteinTarget: goals.proteinTarget ?? null,
        carbsTarget: goals.carbsTarget ?? null,
        fatsTarget: goals.fatsTarget ?? null,
        workoutsPerWeek: goals.workoutsPerWeek ?? null,
        sleepHoursTarget: goals.sleepHoursTarget ?? null,
      })
      .where(eq(userGoals.userId, userId));
    return existing[0];
  } else {
    const [created] = await db
      .insert(userGoals)
      .values({
        id: goals.id,
        userId,
        calorieTarget: goals.calorieTarget ?? null,
        proteinTarget: goals.proteinTarget ?? null,
        carbsTarget: goals.carbsTarget ?? null,
        fatsTarget: goals.fatsTarget ?? null,
        workoutsPerWeek: goals.workoutsPerWeek ?? null,
        sleepHoursTarget: goals.sleepHoursTarget ?? null,
      })
      .returning();
    return created;
  }
}

export async function getBodyGoals(userId: string) {
  return db.select().from(bodyGoals).where(eq(bodyGoals.userId, userId));
}

export async function saveBodyGoal(userId: string, goal: any) {
  const existing = await db
    .select()
    .from(bodyGoals)
    .where(and(eq(bodyGoals.id, goal.id), eq(bodyGoals.userId, userId)));

  if (existing.length > 0) {
    await db
      .update(bodyGoals)
      .set({
        metricName: goal.metricName,
        startValue: goal.startValue,
        goalValue: goal.goalValue,
        unit: goal.unit,
        inspirationNote: goal.inspirationNote ?? null,
      })
      .where(eq(bodyGoals.id, goal.id));
  } else {
    await db.insert(bodyGoals).values({
      id: goal.id,
      userId,
      metricName: goal.metricName,
      startValue: goal.startValue,
      goalValue: goal.goalValue,
      unit: goal.unit,
      inspirationNote: goal.inspirationNote ?? null,
    });
  }
}

export async function deleteBodyGoal(userId: string, id: string) {
  await db.delete(bodyGoals).where(and(eq(bodyGoals.id, id), eq(bodyGoals.userId, userId)));
}
