# FitPulse

## Overview

FitPulse is a comprehensive fitness data analysis platform built as a React Native (Expo) mobile app with an Express backend. It allows users to track workouts, nutrition, and body composition metrics, import data from multiple fitness platforms (FitNotes, Hevy, MyFitnessPal, etc.), and visualize trends through charts, heatmaps, and analysis tools. The app supports iOS, Android, and web via Expo's universal platform support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (React Native / Expo)

- **Framework**: Expo SDK 54 with expo-router v6 for file-based routing
- **Navigation**: Tab-based layout with 4 main tabs (Dashboard, Today, Analyze, Timeline) plus modal screens for logging workouts, nutrition, body metrics, importing data, supplement plans, and goals
- **State Management**: React Context (`FitnessContext`) manages all fitness data (workouts, nutrition, body metrics, supplement plans, daily logs, goals) with server-side persistence via PostgreSQL API
- **Data Fetching**: TanStack React Query is set up for server API calls, with `getApiUrl()` deriving the base URL from `EXPO_PUBLIC_DOMAIN`
- **Styling**: StyleSheet-based with a comprehensive theme system (`constants/colors.ts`) supporting dark and light modes. Uses the Outfit font family throughout
- **Animations**: react-native-reanimated for animated UI elements (e.g., ConsistencyMeter progress bars)
- **Charts/Visualizations**: Custom SVG-based components using react-native-svg (MiniChart, MacroRing, VolumeChart, WorkoutHeatmap)

### Local Data Layer

- **Primary Storage**: AsyncStorage with JSON serialization — all fitness data is stored on-device under `@fitpulse_*` keys
- **Data Operations**: `lib/storage.ts` provides CRUD operations with merge/dedup logic for imports
- **Analysis Engine**: `lib/analysis.ts` contains pure functions for computing streaks, consistency metrics, volume by muscle group, exercise progression, rep range distribution, weight trends, rate of change, nutrition averages, and correlation data
- **CSV Parsing**: `lib/csv-parser.ts` handles importing from FitNotes, Hevy, and MyFitnessPal formats with auto-detection

### Backend (Express)

- **Server**: Express 5 running on the same Replit instance, serves API routes and static assets
- **API Routes**: Defined in `server/routes.ts`, includes a `/api/seed-data` endpoint that parses XLSX files to provide bulk seed data (workouts, nutrition, body metrics)
- **CORS**: Dynamic CORS configuration based on Replit environment variables
- **Storage Layer**: `server/storage.ts` provides full CRUD operations for all data types via PostgreSQL
- **Static Serving**: In production, serves pre-built Expo web assets from `dist/`

### Database Schema (PostgreSQL / Drizzle)

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema** (in `shared/schema.ts`):
  - `users`: id, username, password
  - `workouts`: id, userId, date, exercises (jsonb), duration, notes, source
  - `nutrition_entries`: id, userId, date, calories, protein, carbs, fats, notes, source
  - `body_metrics`: id, userId, date, weight, bodyFat, measurements (jsonb: chest, upperWaist, lowerWaist, hips, leftArm, rightArm, leftForearm, rightForearm, leftThigh, rightThigh; legacy: waist), source
  - `supplement_plans`: id, userId, name, dosage (deprecated text), amount (real), unit (text), active — user's recurring supplement list with structured numeric dosage
  - `daily_logs`: id, userId, date, supplementsTaken (jsonb), sleepHours, sleepQuality, moodScore, moodNotes, alcoholDrinks, alcoholNotes
  - `user_goals`: id, userId, calorieTarget, proteinTarget, carbsTarget, fatsTarget, workoutsPerWeek, sleepHoursTarget
  - `body_goals`: id, userId, metricName, startValue (real), goalValue (real), unit, inspirationNote — transformation progress tracking with start/goal values per body metric
- **Migrations**: Drizzle Kit configured to output to `./migrations` directory

### Build & Deployment

- **Development**: Two parallel processes — `expo:dev` for the Expo dev server and `server:dev` for the Express backend (using tsx)
- **Production Build**: `expo:static:build` runs a custom build script (`scripts/build.js`) that starts Metro, bundles the web app, and outputs to `dist/`. Server is bundled with esbuild.
- **Database Push**: `npm run db:push` uses drizzle-kit to push schema changes

### Key Design Decisions

1. **Server-side data persistence**: All fitness data is stored in PostgreSQL, scoped per user. The FitnessContext fetches from server API endpoints, providing data consistency across sessions.

2. **Custom chart components over charting libraries**: MiniChart, VolumeChart, MacroRing, and WorkoutHeatmap are built with react-native-svg directly, giving full control over appearance and avoiding heavy charting library dependencies.

3. **Context + AsyncStorage over Redux/server state**: Simple Context API pattern keeps the data layer straightforward. All mutations go through the FitnessContext which persists to AsyncStorage.

4. **Multi-format CSV import**: The app supports importing from several fitness platforms with auto-format detection, consolidating heterogeneous data into a unified type system.

## External Dependencies

- **PostgreSQL**: Database provisioned via Replit (connection via `DATABASE_URL` env var). Currently used minimally for user schema.
- **AsyncStorage**: Primary client-side persistence for all fitness tracking data
- **Expo Services**: Splash screen, haptics, document picker, file system, image picker, crypto (UUID generation), location
- **XLSX (SheetJS)**: Server-side parsing of Excel files for seed data import
- **Drizzle ORM + drizzle-zod**: Database ORM and schema validation
- **TanStack React Query**: Server state management and API request caching
- **date-fns**: Date manipulation throughout analysis and display logic
- **react-native-reanimated**: Animation engine for UI transitions
- **react-native-svg**: SVG rendering for custom charts and visualizations
- **patch-package**: Applied via postinstall for dependency patches