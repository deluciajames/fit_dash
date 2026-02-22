# FitPulse

## Overview

FitPulse is a comprehensive fitness data analysis platform built as a React Native (Expo) mobile app with an Express backend. It allows users to track workouts, nutrition, and body composition metrics, import data from multiple fitness platforms (FitNotes, Hevy, MyFitnessPal, etc.), and visualize trends through charts, heatmaps, and analysis tools. The app supports iOS, Android, and web via Expo's universal platform support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (React Native / Expo)

- **Framework**: Expo SDK 54 with expo-router v6 for file-based routing
- **Navigation**: Tab-based layout with 4 main tabs (Dashboard, Track, Analyze, Timeline) plus modal screens for logging workouts, nutrition, body metrics, and importing data
- **State Management**: React Context (`FitnessContext`) manages all fitness data (workouts, nutrition, body metrics, subjective entries) with local persistence via AsyncStorage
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
- **Storage Layer**: `server/storage.ts` has an in-memory storage implementation (`MemStorage`) for user data — currently minimal, with a users table
- **Static Serving**: In production, serves pre-built Expo web assets from `dist/`

### Database Schema (PostgreSQL / Drizzle)

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Currently minimal — just a `users` table with `id`, `username`, and `password` fields defined in `shared/schema.ts`
- **Migrations**: Drizzle Kit configured to output to `./migrations` directory
- **Note**: The database is not heavily used yet. Most fitness data lives in AsyncStorage on the client. The Drizzle/Postgres setup is infrastructure for future server-side persistence or user accounts.

### Build & Deployment

- **Development**: Two parallel processes — `expo:dev` for the Expo dev server and `server:dev` for the Express backend (using tsx)
- **Production Build**: `expo:static:build` runs a custom build script (`scripts/build.js`) that starts Metro, bundles the web app, and outputs to `dist/`. Server is bundled with esbuild.
- **Database Push**: `npm run db:push` uses drizzle-kit to push schema changes

### Key Design Decisions

1. **Client-side data storage over server-side**: Fitness data is stored in AsyncStorage rather than the database. This provides offline-first capability and fast access, but means data doesn't sync across devices. The server primarily serves seed data and could be extended for cloud sync.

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