# Architecture — BookInShorts

This document describes every major module, component, and data flow in the app. It is intended for anyone who wants to understand, extend, or debug the codebase.

---

## Table of Contents

1. [High-Level Overview](#1-high-level-overview)
2. [Navigation & Routing](#2-navigation--routing)
3. [Database Layer](#3-database-layer)
4. [PDF Processing Pipeline](#4-pdf-processing-pipeline)
5. [Summarization Queue](#5-summarization-queue)
6. [LLM Provider Layer](#6-llm-provider-layer)
7. [UI Component Tree](#7-ui-component-tree)
8. [State & Hooks](#8-state--hooks)
9. [Design System](#9-design-system)
10. [Data Flow: End-to-End](#10-data-flow-end-to-end)
11. [Key Architectural Decisions](#11-key-architectural-decisions)

---

## 1. High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        React Native App                      │
│                                                             │
│  ┌──────────┐   ┌──────────────┐   ┌────────────────────┐  │
│  │ Expo     │   │   SQLite DB  │   │  LLM Providers     │  │
│  │ Router   │──▶│  (3 tables)  │◀──│  Ollama / Gemini / │  │
│  │ (nav)    │   │              │   │  Anthropic / OpenAI│  │
│  └──────────┘   └──────────────┘   └────────────────────┘  │
│       │                │                     │              │
│  ┌────▼───────────┐   ┌▼────────────────┐   ┌▼───────────┐ │
│  │  Screen Layer  │   │ Processing Queue│   │PDF Worker  │ │
│  │  (app/ dir)    │   │  (queue.ts)     │   │(WebView +  │ │
│  └────────────────┘   └─────────────────┘   │ pdf.js)    │ │
│                                             └────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

The app is **fully offline-first**. All user data lives in a local SQLite database. The only outbound network calls are to the configured LLM API endpoint.

---

## 2. Navigation & Routing

**Technology:** Expo Router (file-based routing, built on React Navigation)

### Route map

```
/                           → redirected by onboarding gate
/onboarding                 → _layout.tsx (stack)
  /onboarding/              → index.tsx  (Welcome)
  /onboarding/how-it-works  → how-it-works.tsx
  /onboarding/ai-setup      → ai-setup.tsx
/(tabs)                     → _layout.tsx (bottom tab shell)
  /(tabs)/                  → index.tsx  (Library)
  /(tabs)/bookmarks         → bookmarks.tsx
  /(tabs)/settings          → settings.tsx
/book/[id]                  → book/[id].tsx  (Reader — slide_from_bottom)
/content/[chunkId]          → content/[chunkId].tsx  (Full text — slide_from_right)
/add-book                   → add-book.tsx  (Modal — slide_from_bottom)
```

### Onboarding gate (`app/_layout.tsx`)

The root layout runs **once on startup** after fonts and the DB are ready. It reads `onboarding_complete` from SQLite and calls `router.replace()` exactly once using a `didNavigate` ref to prevent loops.

```
Fonts loaded + DB ready
        │
        ▼
 getSetting('onboarding_complete')
        │
   ┌────┴─────┐
 false        true
   │           │
   ▼           ▼
/onboarding  /(tabs)/
```

> **Why not `useSegments`?** Expo Router's route groups (`(tabs)`) are invisible in `useSegments` — `segments[0]` is always `undefined` while on a tab, which causes false redirects. The run-once pattern avoids this entirely.

### Hidden PDF Worker WebView

`_layout.tsx` mounts a 1×1px invisible `<WebView>` that runs pdf.js. It persists for the app's lifetime and is shared across all PDF import operations. Communication happens via `postMessage` / `onMessage`.

---

## 3. Database Layer

**Technology:** `expo-sqlite` (SQLite 3)

### Schema (`lib/db/schema.ts`)

Three tables, created on first launch and migrated safely on every subsequent launch:

#### `books`
| Column | Type | Notes |
|--------|------|-------|
| `id` | TEXT PK | `Date.now().toString(36) + random` |
| `title` | TEXT | From PDF metadata or filename |
| `author` | TEXT | From PDF metadata |
| `file_path` | TEXT | Absolute path or `bundled://` |
| `cover_image_path` | TEXT | JPEG extracted from PDF |
| `total_chunks` | INTEGER | Set after chunking |
| `processing_status` | TEXT | `pending → summarizing → done / failed` |
| `processing_progress` | REAL | 0.0–1.0 |
| `processing_error` | TEXT | Human-readable failure message |
| `current_chunk_index` | INTEGER | Reading position (auto-saved) |
| `created_at` / `updated_at` | INTEGER | Unix ms |

#### `chunks`
| Column | Type | Notes |
|--------|------|-------|
| `id` | TEXT PK | |
| `book_id` | TEXT FK | References `books.id` |
| `chunk_index` | INTEGER | Order within book (0-based) |
| `original_text` | TEXT | Raw extracted text (400–800 words) |
| `summary_title` | TEXT | LLM output |
| `summary_text` | TEXT | LLM output (2–3 sentences) |
| `key_quote` | TEXT | LLM output (exact quote) |
| `chapter_label` | TEXT | LLM output (inferred chapter) |
| `estimated_read_minutes` | INTEGER | LLM output |
| `is_bookmarked` | INTEGER | 0 or 1 |
| `processing_status` | TEXT | `pending → processing → done / failed` |

#### `settings`
Simple key–value store (`key TEXT PK, value TEXT`). Keys used:

| Key | Values |
|-----|--------|
| `onboarding_complete` | `'true'` |
| `llm_provider` | `'ollama' \| 'gemini' \| 'anthropic' \| 'openai'` |
| `llm_api_key` | API key string |
| `llm_model` | Model name string |
| `ollama_base_url` | URL string |
| `theme` | `'system' \| 'light' \| 'dark'` |

### CRUD helpers

Each table has a dedicated file (`books.ts`, `chunks.ts`, `settings.ts`) exposing typed async functions. All functions await `getDatabase()` which returns a cached singleton connection.

---

## 4. PDF Processing Pipeline

```
User picks PDF
      │
      ▼
add-book.tsx
      │  base64-encode file
      ▼
pdf-bridge.ts ──postMessage──▶ Hidden WebView (pdf.js)
                                      │
                               Extract text per page
                                      │
                         ◀──onMessage── page text + metadata
      │
      ▼
chunker.ts
  detectScannedPdf()   ← fewer than 5 words/page → flag as scanned
  chunkText()          ← split into 400–800 word segments
                          breaks at headings or paragraph boundaries
      │
      ▼
SQLite: INSERT chunks (status='pending')
UPDATE book (status='summarizing', total_chunks=N)
      │
      ▼
processBookChunksWindow(bookId, windowSize=10)
```

### PDF extraction (`lib/processing/pdf-bridge.ts`)

- Only **one extraction runs at a time** (global `activeCallback` pattern)
- PDF is passed as base64 to the WebView via `postMessage`
- The WebView's `pdf.js` worker extracts text and fires `onMessage` back with a JSON payload: `{ type: 'pdf-text', pages: [...], metadata: { title, author } }`
- The bridge resolves a Promise with the full result

### Chunker (`lib/processing/chunker.ts`)

- **Word-count based splitting** — targets 400–800 words per chunk
- **Boundary detection** — prefers to break at blank lines, heading patterns (`CHAPTER`, `###`, Roman numerals), or full-stop sentence endings
- **Scanned PDF detection** — if average words/page < 5, returns `{ isScanned: true }` which triggers an OCR re-pass (via a second WebView postMessage with OCR mode)

---

## 5. Summarization Queue

**File:** `lib/processing/queue.ts`

### Windowed processing

Rather than summarizing the entire book upfront, the queue processes chunks in **windows of 10**:

```
Import → summarize chunks 0–9
                │
        User reads to chunk 9
                │
        maybeLoadNextWindow() triggered
                │
        summarize chunks 10–19
                │
        ... and so on
```

This means the first cards are ready within seconds of import, and the user never has to wait for the whole book.

### Per-book lock

```typescript
const processingBooks = new Set<string>();
```

Each book gets its own lock entry. Multiple books can summarize in parallel; the same book cannot have two concurrent processing runs.

### Pre-flight checks (`checkLLMConfig`)

Before processing any chunk, the queue validates:
1. If provider is Ollama + URL is `localhost` → test connection; if unreachable, fail immediately with a helpful message
2. If provider is Ollama + URL is `ollama.com` + no API key → fail immediately
3. If provider is not Ollama + no API key → fail immediately

### Fatal error bail-out

If any chunk fails with a **network**, **model-not-found (404)**, or **auth** error, the queue:
1. Marks all remaining pending chunks as `failed`
2. Marks the book as `failed` with `processing_error` set to the human-readable message
3. Returns immediately — does not waste API calls on subsequent chunks

### Exported API

| Function | Purpose |
|----------|---------|
| `processBookChunksWindow(bookId, windowSize?)` | Process next N pending chunks |
| `processBookChunks(bookId)` | Process ALL pending chunks (used for retry) |
| `retryChunk(chunkId)` | Re-generate summary for a single chunk |
| `resumeAllPendingBooks()` | Resume any `summarizing` books on app foreground |

---

## 6. LLM Provider Layer

**Directory:** `lib/llm/`

### Interface (`interface.ts`)

```typescript
interface LLMProvider {
  summarizeChunk(text: string, config: LLMConfig): Promise<ChunkSummary>;
  testConnection(config: LLMConfig): Promise<boolean>;
}

interface ChunkSummary {
  chapter_label: string;
  summary_title: string;
  summary_text: string;    // 2–3 sentences, max 240 chars
  key_quote: string;       // exact quote, max 120 chars
  estimated_read_minutes: number;
}
```

### System prompt (`SUMMARIZE_SYSTEM_PROMPT`)

The prompt instructs the LLM to:
- Return **only** a JSON object (no markdown, no explanation)
- Prioritize meaning over brevity ("2 sentences > 3 truncated sentences")
- Use exact quotes, not paraphrases
- Never introduce ideas not in the source passage
- Set minimum `estimated_read_minutes = 1`

### Provider router (`index.ts`)

`summarizeChunk(text)` reads the active provider from SQLite via `getLLMConfig()`, then dispatches to the correct adapter. All four providers share the same `SUMMARIZE_SYSTEM_PROMPT` as a system message and pass the chunk text as the user message.

### JSON parsing (`parseChunkSummary`)

Strips markdown code fences if present, then `JSON.parse`. On failure, falls back gracefully:
```
{ chapter_label: 'Key Insight', summary_title: 'Summary', summary_text: raw.slice(0, 200), ... }
```

### Ollama-specific: network error hints

`lib/llm/ollama.ts` inspects error messages and enriches them:
- `localhost` → "On a physical Android device, localhost means the phone itself…"
- `404 model not found` → "Run: `ollama pull MODEL_NAME` then retry"

---

## 7. UI Component Tree

```
RootLayout (_layout.tsx)
├── Hidden PDF WebView (1×1px, opacity 0)
└── Stack Navigator
    ├── Onboarding Stack
    │   ├── OnboardingWelcome
    │   ├── OnboardingHowItWorks
    │   └── OnboardingAISetup
    ├── Tab Navigator
    │   ├── LibraryScreen
    │   │   ├── LLM Warning Banner (conditional)
    │   │   ├── ContinueReadingCard (conditional)
    │   │   ├── FlatList (numColumns=2)
    │   │   │   └── BookCard ×N
    │   │   ├── FAB (+ button)
    │   │   └── BottomNav
    │   ├── BookmarksScreen
    │   │   ├── SectionList (grouped by book)
    │   │   └── BottomNav
    │   └── SettingsScreen
    │       ├── Provider chip row
    │       ├── URL / API key inputs
    │       ├── Model chip row
    │       ├── Test connection button
    │       └── BottomNav
    ├── ReaderScreen (book/[id].tsx)
    │   ├── BlurView Header (fixed)
    │   ├── FlatList (vertical snap)
    │   │   ├── SummaryCard ×N
    │   │   │   ├── ReadingProgress (segment bar)
    │   │   │   ├── Page number ("Page X of Y")
    │   │   │   ├── Chapter label
    │   │   │   ├── Title
    │   │   │   ├── Body text / Empty state
    │   │   │   ├── Quote block (conditional)
    │   │   │   └── Author + Action row (retry, expand, bookmark)
    │   │   └── Loading sentinel card (while summarizing)
    │   └── BlurView Bottom Nav (fixed)
    ├── FullContentScreen (content/[chunkId].tsx)
    └── AddBookModal (add-book.tsx)
        ├── File picker tab
        └── URL import tab
```

### Key components

#### `SummaryCard` (`components/reader/SummaryCard.tsx`)
The core reading unit. Each card occupies exactly one full screen height (`Dimensions.get('screen').height`). Layout: content anchored to top via `topContent` view, `flex: 1` spacer, action row pinned to bottom — so the author/retry/bookmark row is always at the very bottom regardless of content length.

#### `BookCard` (`components/library/BookCard.tsx`)
Two-column grid card. Uses `aspectRatio: 3/4` for the cover thumbnail to maintain proportions regardless of screen width. Processing badge overlaid bottom-right shows `N%` while summarizing.

#### `ReadingProgress` (`components/reader/ReadingProgress.tsx`)
Segmented horizontal bar. Filled segments = done chapters, current = active color, rest = outline. Updates on every swipe.

#### `BottomNav` (`components/ui/BottomNav.tsx`)
Uses `usePathname()` from Expo Router for active tab detection. Library tab is active when `pathname === '/(tabs)/'` OR `pathname === '/'` (Expo Router collapses the group prefix on the root tab). All other tabs match exactly.

---

## 8. State & Hooks

### `useBooks` (`lib/hooks/useBooks.ts`)
Loads all books from SQLite, computes `recentBook` (most recently updated book with `done` status — powers the "Continue Reading" card), and exposes a `search(query)` function for client-side filtering.

### `useSettings` (`lib/hooks/useSettings.ts`)
Reads/writes a single settings key. Returns `[value, setValue]` pair.

### `useTheme` (`lib/hooks/useTheme.ts`)
Returns `Colors` or `DarkColors` token set based on the `theme` setting and system color scheme.

### Local state patterns

- **Reader screen** — `currentIndex` state + `chunksRef` / `bookRef` refs. The FlatList's `onViewableItemsChanged` callback is stable (wrapped in `useRef`) to avoid re-mounting issues on Android. Reading position is persisted to SQLite after each swipe.
- **Polling** — while a book's `processing_status === 'summarizing'`, the reader polls `load()` every 2 seconds to pick up newly completed chunks. Poll stops when status becomes `done` or `failed`.

---

## 9. Design System

**File:** `constants/theme.ts`  
**Design language:** "The Editorial Minimalist / Lumen Narrative"

### Token categories

| Token | Example values |
|-------|---------------|
| `Colors` | `primary`, `onPrimary`, `surface`, `surfaceContainerLow`, `onSurface`, `onSurfaceVariant`, `secondaryContainer`, `error` |
| `Typography` | `displayLg`, `headingMd`, `bodyLg`, `labelSm` — all pre-composed `fontFamily + fontSize + lineHeight` |
| `Spacing` | `xs=4, sm=8, md=12, lg=16, xl=20, xxl=32` |
| `Radius` | `sm=8, md=12, lg=16, xl=20, full=9999` |
| `Shadow` | `card` — cross-platform shadow config |

### Rules enforced everywhere
- **No 1px dividers** — visual separation via background color contrast (`surfaceContainerLowest` on `surfaceContainerLow`)
- **No pure black** — use `onSurface` (`#191c1d`)
- **Dual typeface** — Manrope (headings, display, bold labels) + Inter (body, captions, form fields)
- **Glassmorphism** — bottom nav and reader header use `expo-blur` `BlurView` at 60% intensity + 85% opacity background

---

## 10. Data Flow: End-to-End

### Importing a book

```
1. User taps FAB → /add-book modal opens
2. User picks PDF file (expo-document-picker) or enters URL
3. File loaded as base64 → postMessage → Hidden WebView (pdf.js)
4. WebView extracts text → onMessage → pdf-bridge resolves
5. chunker.ts splits text into 400–800 word chunks
6. SQLite: books INSERT, chunks INSERT (all status='pending')
7. processBookChunksWindow(bookId, 10) called — begins summarizing first 10 chunks
8. User navigated to /book/[id] which polls every 2s
9. As chunks complete (status='done'), they appear in the FlatList
```

### Reading and progressive loading

```
1. User opens book → reader loads all 'done' chunks
2. FlatList renders cards; user swipes up
3. onViewableItemsChanged fires → maybeLoadNextWindow(currentIndex)
4. When currentIndex === chunks.length - 1:
     → processBookChunksWindow(bookId, 10) called for next window
     → Loading sentinel card shown as last item
5. New chunks appear in next 2s poll → sentinel replaced by real cards
```

### Per-card retry

```
1. User taps ↺ icon on a card
2. SummaryCard.handleRetry() → onRetry() prop → book/[id].handleRetry(chunkId)
3. retryChunk(chunkId) in queue.ts:
     a. UPDATE chunk SET processing_status='processing'
     b. summarizeChunk(chunk.original_text) → LLM call
     c. UPDATE chunk SET summary_title=..., summary_text=..., status='done'
     d. Throws on failure → card shows inline error message
4. load() called → chunk reloaded → card re-renders with new summary
```

---

## 11. Key Architectural Decisions

### Why a hidden WebView for PDF parsing?
React Native has no native PDF text extraction API. The hidden WebView runs `pdf.js` (Mozilla's battle-tested library) in a sandboxed browser context. This gives full PDF spec support including complex fonts, CJK text, and multi-column layouts — without a native module.

### Why SQLite over async storage or a remote DB?
Books and chunks are structured relational data with clear foreign keys. SQLite gives transactional writes (no partial chunk inserts), efficient indexed queries (`chunk_index ASC` scans), and zero network dependency — important for an offline-first app.

### Why windowed summarization instead of all-at-once?
A 300-page book produces ~50 chunks. At ~3 seconds/chunk, that's 2.5 minutes before the user can see anything. Windowing the first 10 means first cards appear in ~30 seconds and the user starts reading while the rest generates in the background.

### Why fire-and-forget for the queue?
The summarization queue runs as an async fire-and-forget from the UI. There's no top-level await or blocking — the user can navigate away, close the app (AppState listener re-queues on return), or add another book without interrupting an in-progress job.

### Why `Dimensions.get('screen')` not `'window'`?
On Android, `'window'` excludes the system navigation bar height, causing a 1-pixel mismatch that prevents `snapToInterval` from landing cleanly on card boundaries. `'screen'` gives the true physical display height.

### Why a run-once onboarding guard instead of segment-watching?
Expo Router's route groups (`(tabs)`) are invisible in `useSegments()`. Any guard that watches segments will fire with `segments[0] === undefined` while on a tab screen, potentially redirecting the user back to onboarding mid-session. The run-once approach (fires once when DB + fonts are ready, then `didNavigate.current = true` prevents re-firing) is simpler and correct.
