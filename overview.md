# 📋 Project Overview — AI Quiz Generator (Smart Exam Generator)

> **Purpose:** This file is the AI's project memory. Read this before starting any work to understand the full project without reading every file. Keep it updated when making significant changes.

---

## 1. What This Project Is

An **English-language web application** (with optional Vietnamese UI) that lets users upload a `.txt`, `.docx`, or `.pdf` file containing study material, then uses **Google Gemini API** (`gemini-3.5-flash`) to automatically generate multiple-choice, fill-in-the-blank, and short-answer quiz questions from that content. Users can take the quiz in-browser with instant scoring, AI-powered short-answer grading, and explanations.

**Use case:** Teachers/students upload lecture notes → get a ready-to-use multiple-choice exam.

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3 + Flask (API-only, port 5000) |
| AI/LLM | Google Gemini API (`gemini-3.5-flash`) via `google-generativeai` SDK |
| Frontend | Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 (port 3000) |
| Env vars | `python-dotenv` (`.env` file in `backend/`) |
| CORS | `flask-cors` (allows Next.js dev server to call Flask API) |

---

## 3. File Map

```
d:\university\CodeCatalyst\Test\
├── backend/                        # 🔥 Flask API backend
│   ├── app.py                      # Flask server + Gemini integration (API-only)
│   ├── requirements.txt            # Python dependencies
│   ├── .env                        # (gitignored) GEMINI_API_KEY=xxx
│   └── ai_test_data_smart_exam.txt # Sample test data (English, about AI topics)
├── frontend/                       # 🎨 Next.js frontend
│   ├── package.json                # Node.js dependencies + scripts
│   ├── next.config.ts              # Next.js configuration
│   ├── tsconfig.json               # TypeScript configuration
│   ├── postcss.config.mjs          # PostCSS/Tailwind config
│   ├── eslint.config.mjs           # ESLint configuration
│   ├── next-env.d.ts               # Next.js TypeScript declaration file
│   ├── app/
│   │   ├── layout.tsx              # Root layout (fonts, metadata, providers wrapper)
│   │   ├── page.tsx                # Main page (upload, config, quiz workspace) — uses i18n
│   │   ├── globals.css             # Global styles + Tailwind + light/dark theme vars
│   │   ├── types.ts                # TypeScript type definitions
│   │   ├── mockData.ts             # Sample mock documents for testing
│   │   ├── components/
│   │   │   ├── Providers.tsx       # Client wrapper: Theme + Language + Settings providers
│   │   │   └── SettingsModal.tsx   # Settings modal (theme, language, quiz defaults)
│   │   ├── context/
│   │   │   ├── ThemeContext.tsx     # Light/dark theme context (persisted to localStorage)
│   │   │   ├── LanguageContext.tsx  # EN/VI language context with t() translation helper
│   │   │   └── SettingsContext.tsx  # Default quiz settings context (question count, types)
│   │   └── i18n/
│   │       └── translations.ts     # Translation dictionaries for English and Vietnamese
│   └── public/                     # Static assets
├── overview.md                     # 📋 THIS FILE — project memory for AI
├── rules.md                        # ⚠️ Startup rules every AI must follow
├── README.md                       # Quick Start guide
├── venv/                           # Python virtual environment
└── neo4j_plugins/
    └── apoc.jar                    # ⚠️ UNRELATED — Neo4j APOC plugin, not used by this app
```

### `backend/app.py` — Backend detail

- **`/` (GET):** Returns API status JSON (API-only mode; frontend is served by Next.js separately)
- **`/api/generate` (POST):** Accepts multipart form with `file` (.txt, .docx, or .pdf), optional `question_count` (1–30, default 10), and optional `question_types` (list: `multiple_choice`, `fill_in_blank`, `short_answer`; defaults to `["multiple_choice"]`). Returns JSON: `{ success, questions: [...], total }` or `{ error }`.
- **`/api/grade-short-answer` (POST):** Accepts JSON with `user_answer`, `question`, `model_answer`. Calls Gemini to evaluate the answer. Returns `{ success, score: "correct"|"partial"|"incorrect", feedback }`. Used for AI-powered short-answer auto-grading.
- **`build_prompt()`:** Constructs an English prompt instructing Gemini to output a pure JSON array of questions. Supports mixed question types: multiple-choice (A/B/C/D), fill-in-the-blank, and short answer.
- **`parse_gemini_response()`:** Strips markdown fences, extracts JSON array from Gemini's raw text response.
- Requires `GEMINI_API_KEY` env var. Returns 500 if missing.
- Validates: file must be `.txt` (UTF-8), `.docx`, or `.pdf`, non-empty.
- Text extraction: `.txt` via UTF-8 decode, `.docx` via `python-docx`, `.pdf` via `pypdf`.
- CORS enabled via `flask-cors` to accept requests from Next.js dev server (port 3000).

### `frontend/app/page.tsx` — Next.js Frontend

- **States:** `upload` → `config` → `analyzing` → `workspace`
- **Upload:** Drag & drop or click-to-browse for `.txt`, `.docx`, `.pdf` files
- **Config:** Question count slider, question type checkboxes (Multiple Choice, Fill in Blank, Short Answer), strictness level
- **Analyzing:** Animated progress with terminal-style logs showing Gemini processing steps
- **Workspace (Student View):** Take the generated quiz with answer inputs per question type, submit for scoring
- **Workspace (Educator View):** Audit questions, edit, delete out-of-bounds questions, export as JSON/Markdown
- **Mock documents:** Pre-loaded sample documents for testing without a real file upload
- **API integration:** Calls Flask backend at `POST /api/generate` and `POST /api/grade-short-answer`
- Maps Flask API response format to frontend types via `mapFlaskQuestionToFrontend()`

### `frontend/app/types.ts` — Type Definitions

- `Question`, `SourceParagraph`, `MockDocument`, `ExamConfig`, `AppState`, `WorkspaceRole`, `QuizStatus`

### `frontend/app/mockData.ts` — Sample Data

- Pre-built mock documents with paragraphs and questions for demo/testing purposes

### `frontend/app/i18n/translations.ts` — Internationalization

- Contains `en` (English) and `vi` (Vietnamese) translation dictionaries
- Every UI string key is mapped in both languages
- `getTranslation(key, lang)` resolves the key for the active language, with English fallback
- Used by `LanguageContext`'s `t()` function throughout the app

### `frontend/app/context/` — React Context Providers

- **`ThemeContext.tsx`** — Manages light/dark theme. Reads/writes `segs-theme` in localStorage. Sets `data-theme` attribute on `<html>`.
- **`LanguageContext.tsx`** — Manages EN/VI language. Reads/writes `segs-language` in localStorage. Exposes `t(key)` for translation lookups.
- **`SettingsContext.tsx`** — Manages default quiz settings (question count, types). Reads/writes `segs-defaults` in localStorage.

### `frontend/app/components/` — Reusable Components

- **`Providers.tsx`** — Client-component wrapper that nests `ThemeProvider` → `LanguageProvider` → `SettingsProvider` around children.
- **`SettingsModal.tsx`** — Modal dialog accessible via ⚙️ gear icon in header. Panels: theme toggle (light/dark), language selector (EN/VI), default quiz settings (question count slider 1–30, question type checkboxes).

### `ai_test_data_smart_exam.txt` — Test data

- English text about Artificial Intelligence
- 5 sections: AI Overview, ML/DL, NLP & Generative AI, AI Ethics, Sample Questions
- Used for testing the quiz generator

---

## 4. How to Run

### Backend (Flask API)

```bash
# 1. Navigate to backend
cd backend

# 2. Install dependencies
pip install -r requirements.txt

# 3. Set your API key
# Create/edit a .env file with:
#   GEMINI_API_KEY=your_key_here

# 4. Run
python app.py
# → http://localhost:5000
```

### Frontend (Next.js)

```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Run dev server
npm run dev
# → http://localhost:3000
```

The Next.js frontend calls the Flask backend at `http://localhost:5000` (configured in `frontend/app/page.tsx` as `API_BASE`).

---

## 5. API Contract

### POST `/api/generate`

**Request:** `multipart/form-data`
| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `file` | File | ✅ | — | `.txt` (UTF-8), `.docx`, or `.pdf` |
| `question_count` | int | ❌ | 10 | Number of questions (1–30) |
| `question_types` | list | ❌ | `["multiple_choice"]` | Selected types: `multiple_choice`, `fill_in_blank`, `short_answer` |

**Success Response (200):**
```json
{
  "success": true,
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "question": "What is the question?",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correct_answer": "A",
      "explanation": "Explanation..."
    },
    {
      "id": 2,
      "type": "fill_in_blank",
      "question": "The process of _____ converts text into numerical vectors.",
      "correct_answer": "embedding",
      "explanation": "Explanation..."
    },
    {
      "id": 3,
      "type": "short_answer",
      "question": "Explain the difference between supervised and unsupervised learning.",
      "correct_answer": "Supervised learning uses labeled data...",
      "explanation": "Explanation..."
    }
  ],
  "total": 3
}
```

**Error Response (400/500):**
```json
{ "error": "Error description" }
```

---

## 6. Conventions & Gotchas

- **Language:** All UI strings are in **English** by default, with a Vietnamese (Tiếng Việt) translation available. The language can be toggled via the Settings modal (⚙️ gear icon in header). Translations are stored in `frontend/app/i18n/translations.ts` and accessed via `useLanguage().t(key)`.
- **Theme:** Light and dark mode are supported. The active theme is stored in localStorage (`segs-theme`) and set as `data-theme` on `<html>`. CSS variables in `globals.css` handle both themes. Toggle via Settings modal.
- **Default quiz settings:** Users can set default question count (1–30) and preferred question types (multiple choice, fill-in-blank, short answer) in Settings. These defaults persist in localStorage (`segs-defaults`) and are pre-loaded when entering the config screen.
- **Settings modal:** Accessible via the ⚙️ gear icon in the top-right of the header. Contains theme toggle, language selector, and default quiz settings.
- **Gemini model:** Uses `gemini-3.5-flash` (set in `backend/app.py` as `MODEL_NAME`). The prompt is tuned for Gemini's output patterns.
- **Prompt is strict:** Gemini is instructed to return ONLY a JSON array. The parser handles markdown code fences and extracts `[...]`.
- **Question count clamped:** Min 1, max 30. Values outside this range are silently clamped.
- **Question types:** Three types available — `multiple_choice` (MCQ with A/B/C/D), `fill_in_blank` (text input), `short_answer` (textarea, AI-graded by `/api/grade-short-answer`).
- **`neo4j_plugins/apoc.jar`:** This is a Neo4j database plugin — completely unrelated to the Flask app. Do not modify or delete without asking.
- **No database:** The app is stateless. Quiz data exists only in the browser's memory during a session.
- **No authentication:** The app has no login system. It's designed for local/personal use.
- **Two-server architecture:** Backend (Flask on port 5000) and frontend (Next.js on port 3000) run as separate processes. CORS is enabled on Flask.
- **Frontend API mapping:** The Next.js frontend uses `mapFlaskQuestionToFrontend()` in `page.tsx` to convert Flask question format (`correct_answer`, `question`, `options: {A,B,C,D}`) to frontend format (`correctAnswer`, `questionText`, `options: [...]`).
- **Legacy `templates/` and `static/`:** These folders contain the old vanilla HTML/JS/CSS frontend. They are no longer used and can be safely deleted.

---

## 7. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-07-20 | Initial overview created | AI (project setup) |
| 2026-07-20 | Translated all Vietnamese text to English | AI |
| 2026-07-20 | Added question count range slider (slicer) replacing number input | AI |
| 2026-07-20 | Added 2 new question types: Fill in the Blank & Short Answer (checkboxes) | AI |
| 2026-07-20 | Added `/api/grade-short-answer` endpoint for AI-powered short-answer grading | AI |
| 2026-07-20 | **Major restructure:** Reorganized into `backend/` and `frontend/` folders | AI |
| 2026-07-20 | Replaced vanilla HTML/JS/CSS frontend with Next.js + React + TypeScript + Tailwind | AI |
| 2026-07-20 | Flask backend converted to API-only (CORS enabled, no template rendering) | AI |
| 2026-07-20 | Added `mapFlaskQuestionToFrontend()` adapter for Flask ↔ Next.js data format | AI |
| 2026-07-20 | **Added Settings feature:** theme toggle (light/dark), language toggle (EN/VI), default quiz settings (question count, types) | AI |
| 2026-07-20 | Added i18n support with `translations.ts`, `LanguageContext`, and `useLanguage().t()` | AI |
| 2026-07-20 | Added `ThemeContext` with light/dark CSS variables, persisted to localStorage | AI |
| 2026-07-20 | Created `SettingsModal` component with theme, language, and quiz defaults panels | AI |
| 2026-07-20 | Added `SettingsContext` for persisting default question count and types to localStorage | AI |
| 2026-07-20 | Updated model name to `gemini-3.5-flash` in code; updated overview.md and README.md with full project documentation | AI |
