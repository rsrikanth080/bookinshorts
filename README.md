# BookInShorts

**Turn any PDF book into a swipeable feed of AI-generated summary cards.**

BookInShorts is a React Native (Expo) app for Android that imports PDF books, extracts their text, splits it into chapters, and uses an LLM of your choice to generate concise, beautifully-formatted summary cards — one per chapter. Swipe through like a social feed, bookmark insights, and read at your own pace.

---

## Features

- **PDF import** — pick from device storage or paste a direct URL
- **AI summarization** — works with Ollama (cloud or local), Google Gemini, Anthropic Claude, or OpenAI GPT
- **Progressive loading** — first 10 chapters appear immediately; more generate as you read
- **Vertical snap reader** — TikTok-style swipe-up card navigation
- **Bookmarks** — save any card to a personal insight collection
- **Full-text view** — tap any card to read the original passage
- **Per-card retry** — re-generate a single card's summary if it failed or is blank
- **Getting Started Guide** — pre-loaded demo book so the app is never empty on first launch
- **Offline-first** — all data stored locally in SQLite; no account required

---

## Screenshots

| Library | Reader | Bookmarks | Settings |
|---------|--------|-----------|----------|
| Two-column grid with cover art and processing progress | Full-screen snap cards with progress bar and page counter | Grouped by book, tap to open full content | LLM provider picker, model selector, API key management |

---

## Supported AI Providers

| Provider | Free tier | Requires |
|----------|-----------|---------|
| **Ollama** (cloud) | Paid plans from $20/mo | API key + `https://ollama.com` |
| **Ollama** (local) | Always free | Ollama running on your LAN |
| **Google Gemini** | 15 req/min · 1M tokens/day | Free API key at aistudio.google.com |
| **Anthropic** | Paid | API key at console.anthropic.com |
| **OpenAI** | Paid | API key at platform.openai.com |

> **Recommended for getting started:** Google Gemini — free tier is generous enough for most books.

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| Java | 17 or 21 (not 22+) |
| Android SDK | API 24+ |
| Android device or emulator | — |

---

## Quick Start

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start Expo dev server (for Expo Go hot-reload)
npm start

# 3. Run on connected Android device / emulator
npm run android

# 4. Build a debug APK and install directly on device
bash build-apk.sh
```

The `build-apk.sh` script auto-selects Java 17/21, runs Gradle, and installs the APK via ADB. The final APK is copied to `output/BookInShorts.apk`.

---

## Project Structure

```
BookInShorts/
├── app/                        # Expo Router file-based navigation
│   ├── _layout.tsx             # Root layout — DB init, font load, onboarding gate
│   ├── onboarding/             # 3-screen onboarding flow
│   │   ├── index.tsx           # Welcome screen
│   │   ├── how-it-works.tsx    # Feature walkthrough
│   │   └── ai-setup.tsx        # LLM provider + API key setup
│   ├── (tabs)/                 # Main tab shell
│   │   ├── index.tsx           # Library screen
│   │   ├── bookmarks.tsx       # Saved insights
│   │   └── settings.tsx        # LLM config, theme, reset
│   ├── add-book.tsx            # PDF import modal
│   ├── book/[id].tsx           # Vertical snap reader
│   └── content/[chunkId].tsx   # Full original text view
│
├── components/
│   ├── library/                # BookCard, ContinueReadingCard
│   ├── reader/                 # SummaryCard, ReadingProgress
│   └── ui/                     # BottomNav, FAB, GlassHeader
│
├── lib/
│   ├── db/                     # SQLite schema + CRUD helpers
│   │   ├── schema.ts           # Table definitions + migrations
│   │   ├── books.ts            # Book CRUD
│   │   ├── chunks.ts           # Chunk CRUD + windowed queries
│   │   └── settings.ts         # Key-value settings store
│   ├── llm/                    # LLM provider adapters
│   │   ├── interface.ts        # Shared types + system prompt
│   │   ├── index.ts            # Provider router + config loader
│   │   ├── ollama.ts
│   │   ├── gemini.ts
│   │   ├── anthropic.ts
│   │   └── openai.ts
│   ├── processing/             # PDF pipeline + summarization queue
│   │   ├── pdf-bridge.ts       # WebView ↔ JS message bridge
│   │   ├── pdf-worker-html.ts  # Inlined pdf.js worker HTML
│   │   ├── chunker.ts          # Text splitting + scanned PDF detection
│   │   ├── queue.ts            # Windowed summarization queue
│   │   └── seed.ts             # Getting Started Guide seed data
│   └── hooks/                  # useBooks, useSettings, useTheme
│
├── constants/
│   ├── index.ts                # Provider config, model lists, defaults
│   └── theme.ts                # Design tokens (colors, typography, spacing)
│
├── assets/                     # Icons, splash, pdf-worker.html
├── scripts/generate_icon.py    # Pillow-based icon generator
└── build-apk.sh                # One-command APK builder
```

---

## Architecture Overview

See [ARCHITECTURE.md](./ARCHITECTURE.md) for a deep-dive into every module, the PDF processing pipeline, the summarization queue, the LLM provider layer, and how the components relate to each other.

---

## Development Notes

- **No test suite** — this is a rapid-prototype app; manual testing on device is the workflow
- **SQLite migrations** — `initDatabase()` runs `ALTER TABLE` migrations safely on every launch; adding new columns won't break existing installs
- **Android-specific quirks:**
  - `Dimensions.get('screen')` (not `'window'`) is required for full-height snap scrolling
  - `localhost` on a physical device = the phone itself, not your dev machine — use LAN IP for local Ollama
  - Launcher icons are cached aggressively; uninstall + reinstall to see icon changes
- **Expo Router route groups** — `(tabs)` does not appear in `useSegments()`; navigation guards must not rely on segment matching for tab routes

---

## License

MIT
