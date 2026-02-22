import type { Express } from "express";
import { createServer, type Server } from "node:http";
import * as XLSX from "xlsx";
import * as path from "path";
import * as fs from "fs";
import * as crypto from "crypto";

interface XlsxRow {
  Date?: string;
  Weight?: number;
  BodyFat?: number;
  BF_Source?: string;
  Lean_Mass?: number;
  Fat_Mass?: number;
  Steps?: number;
  Calories?: number;
  Protein?: number;
  Carbs?: number;
  Fat?: number;
  Zozo_Weight?: number;
  Zozo_BodyFat?: number;
  Zozo_Chest?: number;
  Zozo_Arm_R?: number;
  Zozo_Arm_L?: number;
  Zozo_Forearm_R?: number;
  Zozo_Forearm_L?: number;
  Zozo_Waist_Upper?: number;
  Zozo_Waist_Lower?: number;
  Zozo_Hips?: number;
  Zozo_Thigh_R?: number;
  Zozo_Thigh_L?: number;
  FN_Weight?: number;
  FN_BodyFat?: number;
  FN_Chest?: number;
  FN_Waist?: number;
  FN_Hips?: number;
  FN_Shoulders?: number;
  FN_Arm_R?: number;
  FN_Arm_L?: number;
  FN_Thigh_R?: number;
  FN_Thigh_L?: number;
  FN_Calf_R?: number;
  FN_Calf_L?: number;
  MF_Scale_Weight?: number;
  MF_Scale_BF?: number;
  MF_Calories?: number;
  MF_Protein?: number;
  MF_Carbs?: number;
  MF_Fat?: number;
  MFP_Weight?: number;
  MFP_BodyFat?: number;
  MFP_Calories?: number;
  MFP_Protein?: number;
  MFP_Carbs?: number;
  MFP_Fat?: number;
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
  const hash = crypto.createHash('md5').update(`${prefix}-${date}-${suffix || ''}`).digest('hex').slice(0, 8);
  return `${prefix}_${date}_${hash}`;
}

function num(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const n = Number(val);
  return isNaN(n) ? undefined : n;
}

function parseDate(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'number') {
    const d = XLSX.SSF.parse_date_code(val);
    if (d) {
      return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    }
  }
  const s = String(val).trim();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return match[0];
  return null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get('/api/seed-data', (_req, res) => {
    const xlsxFiles = [
      path.resolve(process.cwd(), 'attached_assets', 'unified_fitness_timeline_v5_1771785508317.xlsx'),
      path.resolve(process.cwd(), 'attached_assets', 'unified_fitness_timeline_v5_1771714617513.xlsx'),
    ];

    let filePath = '';
    for (const f of xlsxFiles) {
      if (fs.existsSync(f)) {
        filePath = f;
        break;
      }
    }

    if (!filePath) {
      return res.status(404).json({ error: 'No data file found' });
    }

    try {
      const workbook = XLSX.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: XlsxRow[] = XLSX.utils.sheet_to_json(sheet);

      const workouts: any[] = [];
      const nutritionEntries: any[] = [];
      const bodyMetrics: any[] = [];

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

          let source: string = 'manual';
          const ws = row.Workout_Source || '';
          if (ws.toLowerCase().includes('hevy') || hasHevyWorkout) source = 'hevy';
          else if (ws.toLowerCase().includes('fitnotes') || ws.toLowerCase().includes('fn') || hasFnWorkout) source = 'fitnotes';

          const avgRepsPerSet = totalSets > 0 ? Math.round(totalReps / totalSets) : 10;
          const avgWeightPerRep = totalReps > 0 ? Math.round(totalVolume / totalReps) : 0;

          const exerciseName = row.FC_Workout || 'Training Session';
          const notes = row.FC_Notes || undefined;

          workouts.push({
            id: makeId('w', date, source),
            date,
            exercises: [{
              name: exerciseName,
              muscleGroup: 'Other',
              sets: Array.from({ length: Math.min(totalSets, 20) || 1 }, () => ({
                reps: avgRepsPerSet,
                weight: avgWeightPerRep,
              })),
            }],
            duration: undefined,
            notes,
            source,
          });
        }

        const cal = num(row.Calories);
        const prot = num(row.Protein);
        const carbs = num(row.Carbs);
        const fat = num(row.Fat);

        if (cal && cal > 0) {
          let nutSource: string = 'manual';
          if (num(row.MF_Calories)) nutSource = 'macrofactor';
          else if (num(row.MFP_Calories)) nutSource = 'myfitnesspal';

          nutritionEntries.push({
            id: makeId('n', date, nutSource),
            date,
            calories: Math.round(cal),
            protein: Math.round(prot || 0),
            carbs: Math.round(carbs || 0),
            fats: Math.round(fat || 0),
            source: nutSource,
          });
        }

        const weight = num(row.Weight);
        const bf = num(row.BodyFat);
        const hasZozo = num(row.Zozo_Chest) || num(row.Zozo_Arm_R) || num(row.Zozo_Waist_Upper);
        const hasFnBody = num(row.FN_Chest) || num(row.FN_Arm_R) || num(row.FN_Waist);
        const hasMf = num(row.MF_Scale_Weight);

        if (weight || bf || hasZozo || hasFnBody || hasMf) {
          let bodySource: string = 'manual';
          if (hasZozo) bodySource = 'zozofit';
          else if (hasFnBody) bodySource = 'fitnotes';
          else if (hasMf) bodySource = 'macrofactor';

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

          bodyMetrics.push({
            id: makeId('b', date, bodySource),
            date,
            weight: weight ? Math.round(weight * 10) / 10 : undefined,
            bodyFat: bf ? Math.round(bf * 10) / 10 : undefined,
            measurements: Object.keys(measurements).length > 0 ? measurements : undefined,
            source: bodySource,
          });
        }
      }

      res.json({
        workouts,
        nutrition: nutritionEntries,
        bodyMetrics,
        summary: {
          totalRows: rows.length,
          workoutDays: workouts.length,
          nutritionDays: nutritionEntries.length,
          bodyMetricDays: bodyMetrics.length,
          dateRange: rows.length > 0 ? {
            first: parseDate(rows[0].Date),
            last: parseDate(rows[rows.length - 1].Date),
          } : null,
        },
      });
    } catch (err: any) {
      console.error('Error parsing XLSX:', err);
      res.status(500).json({ error: 'Failed to parse data file', details: err.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
