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
    hips?: number;
    leftArm?: number;
    rightArm?: number;
    leftThigh?: number;
    rightThigh?: number;
  }>(),
  source: text("source").notNull().default("manual"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
