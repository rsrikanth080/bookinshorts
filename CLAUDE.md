# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this app does

BookInShorts is a React Native (Expo) app for Android that turns PDF books into digestible AI-generated summary cards. Users import PDFs from device storage or URL, the app extracts text (with OCR fallback for scanned PDFs), splits it into chunks, and sends each chunk to an LLM to generate a structured summary card (title, 2–3 sentence summary, key quote, reading time).

## Commands

```bash
# Start Expo dev server (for hot reload / Expo Go)
npm start

# Run on Android device/emulator
npm run android

# Build a debug APK (handles all prereqs, Java version selection, and ADB install)
bash build-apk.sh

# Install dependencies (use legacy peer deps flag)
npm install --legacy-peer-deps
```

**APK build requirements:** Java 17 or 21 (not 22+), Android SDK, Gradle. The `build-apk.sh` script auto-selects the right Java version via `java_home` and copies the final APK to `output/BookInShorts.apk`.

There are no automated tests in this project.

## Architecture

### Routing (Expo Router file-based)
- `app/_layout.tsx` — root layout: initializes SQLite DB, seeds "Getting Started" guide, checks onboarding state, mounts the hidden PDF worker WebView, and resumes any interrupted summarization jobs on foreground
- `app/onboarding/` — 3-screen flow (welcome → how-it-works → AI setup); gated by `onboarding_complete` setting
- `app/(tabs)/` — main tab shell: Library (`index.tsx`), Bookmarks, Settings
- `app/add-book.tsx` — modal for importing PDFs
- `app/book/[id].tsx` — book detail / chapter list
- `app/content/[chunkId].tsx` — full summary card reader

### PDF processing pipeline
PDF import follows this chain, all triggered from `app/add-book.tsx`:

1. **PDF extraction** — `lib/processing/pdf-bridge.ts` sends base64-encoded PDF to a hidden `react-native-webview` (`assets/pdf-worker.html`) via `postMessage`, receives text back asynchronously. Only one extraction runs at a time (global `activeCallback`).
2. **Scanned PDF detection** — `lib/processing/chunker.ts:detectScannedPdf` flags PDFs with <5 words/page; triggers a second OCR pass.
3. **Chunking** — `lib/processing/chunker.ts:chunkText` splits text into 400–800 word chunks, breaking at headings or paragraph boundaries.
4. **Summarization queue** — `lib/processing/queue.ts:processBookChunks` processes chunks in batches of 5, calling the configured LLM for each. Runs as fire-and-forget; `resumeAllPendingBooks` re-queues any `summarizing` books on app foreground (called from `_layout.tsx`'s `AppState` listener).

### LLM integration (`lib/llm/`)
- `interface.ts` defines `LLMProvider`, `LLMConfig`, `ChunkSummary`, and the shared `SUMMARIZE_SYSTEM_PROMPT`
- `index.ts` routes to the active provider (OpenAI, Anthropic, Gemini, Ollama) by reading settings from SQLite
- Default provider is Ollama (`http://localhost:11434`). Users configure their provider and API key during onboarding (`app/onboarding/ai-setup.tsx`).
- LLM config is persisted in the `settings` SQLite table under keys: `llm_provider`, `llm_api_key`, `llm_model`, `ollama_base_url`

### Database (`lib/db/`)
SQLite via `expo-sqlite`. Three tables: `books`, `chunks`, `settings`. Schema is created on first run in `lib/db/schema.ts:initDatabase`. Processing statuses flow: `pending → summarizing → done` (books), `pending → processing → done/failed` (chunks).

### Design system (`constants/theme.ts`)
"The Editorial Minimalist" / "Lumen Narrative" design. Key rules:
- **No 1px dividers** — use background color shifts (`surfaceContainerLowest` on `surfaceContainerLow`)
- **No pure black** — use `onSurface` (#191c1d)
- Dual typeface: Manrope (headings/display) + Inter (body/labels)
- Tokens: `Colors`, `DarkColors`, `Typography`, `Spacing`, `Radius`, `Shadow` — always use these, never hardcode values
- FAB/bottom nav use glassmorphism (80% opacity + backdrop blur)

### Hooks (`lib/hooks/`)
- `useBooks` — loads book list, tracks `recentBook` (most-recently updated with `done` status), supports search
- `useSettings` — reads/writes individual settings keys
- `useTheme` — returns `Colors` or `DarkColors` based on `theme` setting
