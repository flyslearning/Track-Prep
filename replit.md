# TrackPrep

## Overview

TrackPrep is a mobile-first study productivity app built with React Native and Expo. It helps students organize their study materials, track progress, and stay focused through several integrated tools:

- **Multi-level Syllabus Tracker** — Create subjects with hierarchical topics (Subject → Unit → Topic → Subtopic → Task) with status tracking and progress calculation
- **Pomodoro Focus Timer** — Configurable study/break cycles with automatic session logging
- **Flashcard System** — Spaced repetition flashcard decks with review scheduling
- **Notes** — Rich notes with tagging, pinning, and checklists
- **Study Analytics** — Daily goal tracking, streak system, and session history

The app currently stores all data locally using AsyncStorage (no authentication required). There is a backend Express server scaffolded but mostly unused — the server-side has a placeholder User schema and in-memory storage that aren't actively used by the app.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (React Native / Expo)

- **Framework**: Expo SDK 54 with expo-router for file-based routing
- **Navigation**: Tab-based layout with 5 tabs (Home, Syllabus, Timer, Cards, Notes) plus stack screens for detail views
- **State Management**: React Context (`lib/context.tsx`) provides a centralized `AppProvider` that loads all data from AsyncStorage on mount and exposes CRUD operations
- **Data Fetching**: TanStack React Query is installed and configured (`lib/query-client.ts`) but currently the app uses local storage directly rather than API calls
- **Animations**: react-native-reanimated for smooth transitions, progress rings, card flips
- **Styling**: Dark theme with a purple/violet accent palette defined in `constants/colors.ts`. Uses StyleSheet throughout (no CSS-in-JS library)
- **Fonts**: Inter font family (Regular, Medium, SemiBold, Bold) via `@expo-google-fonts/inter`
- **Haptic Feedback**: expo-haptics for tactile responses on actions

### Data Layer

- **Local Storage**: All app data (syllabi, topics, sessions, flashcards, notes, streaks, settings) is persisted via `@react-native-async-storage/async-storage`
- **Data Models** (defined in `lib/storage.ts`):
  - `Syllabus` — study subjects with color, deadline, description
  - `Topic` — hierarchical items within a syllabus (supports parent-child via `parentTopicId` and `level`)
  - `StudySession` — logged timer sessions with start/end times and duration
  - `FlashcardDeck` / `Flashcard` — spaced repetition cards with ease factor, interval, and next review date
  - `Note` — text notes with tags, pinning, and checklist items
  - `StreakData` — daily study tracking (minutes studied, sessions completed, cards reviewed)
  - `AppSettings` — timer configuration (study duration, break durations, cycles, daily goal)
- **ID Generation**: Uses `expo-crypto` (`Crypto.randomUUID()`)

### Backend (Express)

- **Server**: Express 5 running on the same Replit instance, serves the landing page in production and proxies to Metro in development
- **Database Schema**: Drizzle ORM with PostgreSQL configured (`shared/schema.ts`) but only has a `users` table that isn't used by the app
- **Storage**: `server/storage.ts` has an in-memory `MemStorage` class — a placeholder not connected to the app's actual functionality
- **Routes**: `server/routes.ts` is essentially empty — no API endpoints are defined yet
- **CORS**: Configured to allow Replit domains and localhost origins

### Key Routing Structure

```
app/
  (tabs)/           — Tab navigator
    index.tsx       — Home dashboard with goal ring, streak, quick actions
    syllabus.tsx    — List of syllabi
    timer.tsx       — Pomodoro timer
    cards.tsx       — Flashcard decks list
    notes.tsx       — Notes list
  syllabus/[id].tsx — Syllabus detail with hierarchical topics
  deck/[id].tsx     — Deck detail with card management
  note/[id].tsx     — Note editor
  review/[id].tsx   — Flashcard review session
  focus.tsx         — Full-screen focus timer modal
  settings.tsx      — App settings
  history.tsx       — Study session history
```

### Build & Development

- **Dev mode**: Runs Metro bundler (Expo) + Express server concurrently. Express proxies to Metro for web builds.
- **Production**: Static web export via custom build script (`scripts/build.js`), served by Express
- **Database migrations**: `drizzle-kit push` for schema changes (currently minimal schema)

## External Dependencies

- **AsyncStorage** (`@react-native-async-storage/async-storage`) — Primary data persistence layer
- **PostgreSQL** (via Drizzle ORM) — Configured but not actively used by the app. The `DATABASE_URL` env var is expected by drizzle config. Schema only has a `users` table.
- **Expo Services** — Font loading, haptics, crypto, image picker, linear gradients, blur effects, splash screen
- **TanStack React Query** — Installed and configured with API request helpers but not actively used for data fetching (app uses local storage instead)
- **No authentication** — The app is designed to work without user accounts. The server-side user schema is a leftover template.
- **No external APIs** — All functionality is self-contained; no third-party API integrations