import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  exercises: jsonb("exercises").notNull().$type<{
    name: string;
    muscleGroup: string;
    sets: { reps: number; weight: number; rpe?: number; isWarmup?: boolean }[];
  }[]>(),
  duration: integer("duration"),
  notes: text("notes"),
  source: text("source").notNull().default("manual"),
});

export const nutritionEntries = pgTable("nutrition_entries", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  calories: integer("calories").notNull(),
  protein: integer("protein").notNull().default(0),
  carbs: integer("carbs").notNull().default(0),
  fats: integer("fats").notNull().default(0),
  notes: text("notes"),
  source: text("source").notNull().default("manual"),
});

export const bodyMetrics = pgTable("body_metrics", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  weight: real("weight"),
  bodyFat: real("body_fat"),
  measurements: jsonb("measurements").$type<{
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
  }>(),
  source: text("source").notNull().default("manual"),
});

export const supplementPlans = pgTable("supplement_plans", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  dosage: text("dosage"),
  amount: real("amount"),
  unit: text("unit"),
  active: boolean("active").notNull().default(true),
});

export const dailyLogs = pgTable("daily_logs", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  date: text("date").notNull(),
  supplementsTaken: jsonb("supplements_taken").$type<{ id: string; amount: number | null; taken: boolean }[]>().default(sql`'[]'::jsonb`),
  sleepHours: real("sleep_hours"),
  sleepQuality: integer("sleep_quality"),
  moodScore: integer("mood_score"),
  moodNotes: text("mood_notes"),
  alcoholDrinks: real("alcohol_drinks"),
  alcoholNotes: text("alcohol_notes"),
});

export const userGoals = pgTable("user_goals", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  calorieTarget: integer("calorie_target"),
  proteinTarget: integer("protein_target"),
  carbsTarget: integer("carbs_target"),
  fatsTarget: integer("fats_target"),
  workoutsPerWeek: integer("workouts_per_week"),
  sleepHoursTarget: real("sleep_hours_target"),
});

export const bodyGoals = pgTable("body_goals", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  metricName: text("metric_name").notNull(),
  startValue: real("start_value").notNull(),
  goalValue: real("goal_value").notNull(),
  unit: text("unit").notNull(),
  inspirationNote: text("inspiration_note"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type SupplementPlan = typeof supplementPlans.$inferSelect;
export type DailyLog = typeof dailyLogs.$inferSelect;
export type UserGoals = typeof userGoals.$inferSelect;
export type BodyGoal = typeof bodyGoals.$inferSelect;
