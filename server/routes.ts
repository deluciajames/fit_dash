import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "node:http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import * as storage from "./storage";
import * as XLSX from "xlsx";
import * as path from "path";
import * as fs from "fs";
import * as crypto from "crypto";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
}

interface XlsxRow {
  Date?: string | number;
  Weight?: number;
  BodyFat?: number;
  Calories?: number;
  Protein?: number;
  Carbs?: number;
  Fat?: number;
  Zozo_Chest?: number;
  Zozo_Arm_R?: number;
  Zozo_Arm_L?: number;
  Zozo_Waist_Upper?: number;
  Zozo_Hips?: number;
  Zozo_Thigh_R?: number;
  Zozo_Thigh_L?: number;
  FN_Chest?: number;
  FN_Arm_R?: number;
  FN_Arm_L?: number;
  FN_Waist?: number;
  FN_Hips?: number;
  FN_Thigh_R?: number;
  FN_Thigh_L?: number;
  MF_Scale_Weight?: number;
  MF_Scale_BF?: number;
  MF_Calories?: number;
  MFP_Calories?: number;
  FN_Sets?: number;
  FN_Reps?: number;
  FN_Volume?: number;
  FN_Workout?: number;
  Hevy_Sets?: number;
  Hevy_Reps?: number;
  Hevy_Volume?: number;
  Hevy_Workout?: number;
  Sets?: number;
  Total_Reps?: number;
  Volume?: number;
  Workout?: number;
  Workout_Source?: string;
  FC_Workout?: string;
  FC_Notes?: string;
}

function makeId(prefix: string, date: string, suffix?: string): string {
  const hash = crypto.createHash("md5").update(`${prefix}-${date}-${suffix || ""}`).digest("hex").slice(0, 8);
  return `${prefix}_${date}_${hash}`;
}

function num(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const n = Number(val);
  return isNaN(n) ? undefined : n;
}

function parseDate(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "number") {
    const d = XLSX.SSF.parse_date_code(val);
    if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  const s = String(val).trim();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return match[0];
  return null;
}

function parseXlsx(): { workouts: any[]; nutrition: any[]; bodyMetrics: any[]; summary: any } {
  const xlsxFiles = [
    path.resolve(process.cwd(), "attached_assets", "unified_fitness_timeline_v5_1771785508317.xlsx"),
    path.resolve(process.cwd(), "attached_assets", "unified_fitness_timeline_v5_1771714617513.xlsx"),
  ];

  let filePath = "";
  for (const f of xlsxFiles) {
    if (fs.existsSync(f)) { filePath = f; break; }
  }
  if (!filePath) throw new Error("No data file found");

  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: XlsxRow[] = XLSX.utils.sheet_to_json(sheet);

  const workoutsList: any[] = [];
  const nutritionList: any[] = [];
  const bodyMetricsList: any[] = [];

  for (const row of rows) {
    const date = parseDate(row.Date);
    if (!date) continue;

    const hasFnWorkout = num(row.FN_Workout) === 1 || (num(row.FN_Sets) && num(row.FN_Sets)! > 0);
    const hasHevyWorkout = num(row.Hevy_Workout) === 1 || (num(row.Hevy_Sets) && num(row.Hevy_Sets)! > 0);
    const hasWorkout = num(row.Workout) === 1 || hasFnWorkout || hasHevyWorkout;

    if (hasWorkout) {
      const totalSets = num(row.Sets) || num(row.FN_Sets) || num(row.Hevy_Sets) || 0;
      const totalReps = num(row.Total_Reps) || num(row.FN_Reps) || num(row.Hevy_Reps) || 0;
      const totalVolume = num(row.Volume) || num(row.FN_Volume) || num(row.Hevy_Volume) || 0;

      let source = "manual";
      const ws = row.Workout_Source || "";
      if (ws.toLowerCase().includes("hevy") || hasHevyWorkout) source = "hevy";
      else if (ws.toLowerCase().includes("fitnotes") || ws.toLowerCase().includes("fn") || hasFnWorkout) source = "fitnotes";

      const avgRepsPerSet = totalSets > 0 ? Math.round(totalReps / totalSets) : 10;
      const avgWeightPerRep = totalReps > 0 ? Math.round(totalVolume / totalReps) : 0;

      workoutsList.push({
        id: makeId("w", date, source),
        date,
        exercises: [{
          name: row.FC_Workout || "Training Session",
          muscleGroup: "Other",
          sets: Array.from({ length: Math.min(totalSets, 20) || 1 }, () => ({
            reps: avgRepsPerSet,
            weight: avgWeightPerRep,
          })),
        }],
        notes: row.FC_Notes || undefined,
        source,
      });
    }

    const cal = num(row.Calories);
    if (cal && cal > 0) {
      let nutSource = "manual";
      if (num(row.MF_Calories)) nutSource = "macrofactor";
      else if (num(row.MFP_Calories)) nutSource = "myfitnesspal";

      nutritionList.push({
        id: makeId("n", date, nutSource),
        date,
        calories: Math.round(cal),
        protein: Math.round(num(row.Protein) || 0),
        carbs: Math.round(num(row.Carbs) || 0),
        fats: Math.round(num(row.Fat) || 0),
        source: nutSource,
      });
    }

    const weight = num(row.Weight);
    const bf = num(row.BodyFat);
    const hasZozo = num(row.Zozo_Chest) || num(row.Zozo_Arm_R) || num(row.Zozo_Waist_Upper);
    const hasFnBody = num(row.FN_Chest) || num(row.FN_Arm_R) || num(row.FN_Waist);
    const hasMf = num(row.MF_Scale_Weight);

    if (weight || bf || hasZozo || hasFnBody || hasMf) {
      let bodySource = "manual";
      if (hasZozo) bodySource = "zozofit";
      else if (hasFnBody) bodySource = "fitnotes";
      else if (hasMf) bodySource = "macrofactor";

      const measurements: any = {};
      if (hasZozo) {
        if (num(row.Zozo_Chest)) measurements.chest = num(row.Zozo_Chest);
        if (num(row.Zozo_Arm_R)) measurements.rightArm = num(row.Zozo_Arm_R);
        if (num(row.Zozo_Arm_L)) measurements.leftArm = num(row.Zozo_Arm_L);
        if (num(row.Zozo_Waist_Upper)) measurements.waist = num(row.Zozo_Waist_Upper);
        if (num(row.Zozo_Hips)) measurements.hips = num(row.Zozo_Hips);
        if (num(row.Zozo_Thigh_R)) measurements.rightThigh = num(row.Zozo_Thigh_R);
        if (num(row.Zozo_Thigh_L)) measurements.leftThigh = num(row.Zozo_Thigh_L);
      } else if (hasFnBody) {
        if (num(row.FN_Chest)) measurements.chest = num(row.FN_Chest);
        if (num(row.FN_Arm_R)) measurements.rightArm = num(row.FN_Arm_R);
        if (num(row.FN_Arm_L)) measurements.leftArm = num(row.FN_Arm_L);
        if (num(row.FN_Waist)) measurements.waist = num(row.FN_Waist);
        if (num(row.FN_Hips)) measurements.hips = num(row.FN_Hips);
        if (num(row.FN_Thigh_R)) measurements.rightThigh = num(row.FN_Thigh_R);
        if (num(row.FN_Thigh_L)) measurements.leftThigh = num(row.FN_Thigh_L);
      }

      bodyMetricsList.push({
        id: makeId("b", date, bodySource),
        date,
        weight: weight ? Math.round(weight * 10) / 10 : undefined,
        bodyFat: bf ? Math.round(bf * 10) / 10 : undefined,
        measurements: Object.keys(measurements).length > 0 ? measurements : undefined,
        source: bodySource,
      });
    }
  }

  return {
    workouts: workoutsList,
    nutrition: nutritionList,
    bodyMetrics: bodyMetricsList,
    summary: {
      totalRows: rows.length,
      workoutDays: workoutsList.length,
      nutritionDays: nutritionList.length,
      bodyMetricDays: bodyMetricsList.length,
      dateRange: rows.length > 0 ? { first: parseDate(rows[0].Date), last: parseDate(rows[rows.length - 1].Date) } : null,
    },
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  const PgSession = connectPgSimple(session);

  app.use(
    session({
      store: new PgSession({
        pool: pool as any,
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "fitpulse-dev-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      },
    })
  );

  app.post("/api/register", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }
      if (password.length < 4) {
        return res.status(400).json({ error: "Password must be at least 4 characters" });
      }
      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(409).json({ error: "Username already taken" });
      }
      const user = await storage.createUser({ username, password });
      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username });
    } catch (err: any) {
      console.error("Register error:", err);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }
      const user = await storage.authenticateUser(username, password);
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }
      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username });
    } catch (err: any) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ error: "Logout failed" });
      res.json({ ok: true });
    });
  });

  app.get("/api/user", async (req: Request, res: Response) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    res.json({ id: user.id, username: user.username });
  });

  app.get("/api/workouts", requireAuth, async (req: Request, res: Response) => {
    const data = await storage.getWorkouts(req.session.userId!);
    res.json(data.map((w) => ({
      id: w.id,
      date: w.date,
      exercises: w.exercises,
      duration: w.duration,
      notes: w.notes,
      source: w.source,
    })));
  });

  app.post("/api/workouts", requireAuth, async (req: Request, res: Response) => {
    await storage.saveWorkout(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.delete("/api/workouts/:id", requireAuth, async (req: Request, res: Response) => {
    await storage.deleteWorkout(req.session.userId!, req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/nutrition", requireAuth, async (req: Request, res: Response) => {
    const data = await storage.getNutrition(req.session.userId!);
    res.json(data.map((n) => ({
      id: n.id,
      date: n.date,
      calories: n.calories,
      protein: n.protein,
      carbs: n.carbs,
      fats: n.fats,
      notes: n.notes,
      source: n.source,
    })));
  });

  app.post("/api/nutrition", requireAuth, async (req: Request, res: Response) => {
    await storage.saveNutritionEntry(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.delete("/api/nutrition/:id", requireAuth, async (req: Request, res: Response) => {
    await storage.deleteNutritionEntry(req.session.userId!, req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/body-metrics", requireAuth, async (req: Request, res: Response) => {
    const data = await storage.getBodyMetrics(req.session.userId!);
    res.json(data.map((b) => ({
      id: b.id,
      date: b.date,
      weight: b.weight,
      bodyFat: b.bodyFat,
      measurements: b.measurements,
      source: b.source,
    })));
  });

  app.post("/api/body-metrics", requireAuth, async (req: Request, res: Response) => {
    await storage.saveBodyMetric(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.delete("/api/body-metrics/:id", requireAuth, async (req: Request, res: Response) => {
    await storage.deleteBodyMetric(req.session.userId!, req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/supplement-plans", requireAuth, async (req: Request, res: Response) => {
    const data = await storage.getSupplementPlans(req.session.userId!);
    res.json(data.map((s) => ({
      id: s.id,
      name: s.name,
      dosage: s.dosage,
      amount: s.amount,
      unit: s.unit,
      active: s.active,
    })));
  });

  app.post("/api/supplement-plans", requireAuth, async (req: Request, res: Response) => {
    await storage.saveSupplementPlan(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.delete("/api/supplement-plans/:id", requireAuth, async (req: Request, res: Response) => {
    await storage.deleteSupplementPlan(req.session.userId!, req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/daily-logs/:date", requireAuth, async (req: Request, res: Response) => {
    const log = await storage.getDailyLog(req.session.userId!, req.params.date);
    res.json(log);
  });

  app.get("/api/daily-logs", requireAuth, async (req: Request, res: Response) => {
    const logs = await storage.getDailyLogs(req.session.userId!);
    res.json(logs);
  });

  app.post("/api/daily-logs", requireAuth, async (req: Request, res: Response) => {
    const result = await storage.saveDailyLog(req.session.userId!, req.body);
    res.json(result);
  });

  app.get("/api/goals", requireAuth, async (req: Request, res: Response) => {
    const goals = await storage.getUserGoals(req.session.userId!);
    res.json(goals);
  });

  app.post("/api/goals", requireAuth, async (req: Request, res: Response) => {
    await storage.saveUserGoals(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.get("/api/body-goals", requireAuth, async (req: Request, res: Response) => {
    const goals = await storage.getBodyGoals(req.session.userId!);
    res.json(goals.map((g) => ({
      id: g.id,
      metricName: g.metricName,
      startValue: g.startValue,
      goalValue: g.goalValue,
      unit: g.unit,
      inspirationNote: g.inspirationNote,
    })));
  });

  app.post("/api/body-goals", requireAuth, async (req: Request, res: Response) => {
    await storage.saveBodyGoal(req.session.userId!, req.body);
    res.json({ ok: true });
  });

  app.delete("/api/body-goals/:id", requireAuth, async (req: Request, res: Response) => {
    await storage.deleteBodyGoal(req.session.userId!, req.params.id);
    res.json({ ok: true });
  });

  app.post("/api/seed-data", requireAuth, async (req: Request, res: Response) => {
    try {
      const parsed = parseXlsx();

      await storage.clearUserData(req.session.userId!);

      await storage.bulkInsertWorkouts(req.session.userId!, parsed.workouts);
      await storage.bulkInsertNutrition(req.session.userId!, parsed.nutrition);
      await storage.bulkInsertBodyMetrics(req.session.userId!, parsed.bodyMetrics);

      res.json({
        ok: true,
        summary: parsed.summary,
      });
    } catch (err: any) {
      console.error("Seed data error:", err);
      res.status(500).json({ error: "Failed to load data", details: err.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
