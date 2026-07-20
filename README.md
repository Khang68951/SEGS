# 📝 SEGS — Smart Exam Generator System

**Strict Context-Bounding Grounded AI Exam Generator** — Eliminate hallucination, ensure 100% curriculum alignment.

SEGS is an English-language web application (with optional Vietnamese UI) that lets users upload study material (`.txt`, `.docx`, or `.pdf`) and uses the **Google Gemini API** to automatically generate multiple-choice, fill-in-the-blank, and short-answer quiz questions. Users can take quizzes in-browser with instant scoring, AI-powered short-answer grading, and export exams as JSON or Markdown.

---

## ✨ Features

- **📤 File Upload** — Drag & drop or browse `.txt`, `.docx`, `.pdf` files (max 15 MB)
- **🎛️ Configurable Quizzes** — Set question count (1–30), choose question types (MCQ, fill-in-the-blank, short answer), and strictness level
- **🤖 AI-Powered Generation** — Uses Google Gemini (`gemini-3.5-flash`) with strict context-bounding prompts to minimize hallucinations
- **📝 Mixed Question Types**:
  - **Multiple Choice** — A/B/C/D with one correct answer
  - **Fill in the Blank** — Text input with keyword matching
  - **Short Answer** — Open-ended with AI-powered auto-grading via `/api/grade-short-answer`
- **👨‍🎓 Student View** — Take quizzes interactively, submit for instant scoring with explanations
- **👨‍🏫 Educator Audit View** — Inspect questions for out-of-bounds (hallucination) content, edit or delete questions, prune OOB items, export as JSON or Markdown
- **🌗 Light/Dark Theme** — Toggle via Settings modal, persisted to `localStorage`
- **🌐 Internationalization** — English (default) and Vietnamese (Tiếng Việt) UI, toggle via Settings
- **⚙️ Persistent Settings** — Default question count and types saved across sessions
- **📄 Mock Documents** — Pre-loaded sample documents (AI Ethics, Photosynthesis) for testing without real file uploads

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Python 3 + Flask (API-only, port 5000) |
| **AI/LLM** | Google Gemini API (`gemini-3.5-flash`) via `google-generativeai` SDK |
| **Frontend** | Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 (port 3000) |
| **File Parsing** | `pypdf` (PDF), `python-docx` (DOCX), UTF-8 (TXT) |
| **CORS** | `flask-cors` |
| **Environment** | `python-dotenv` for `.env` file |
| **Icons** | `lucide-react` |

---

## 📁 Project Structure

```
├── backend/                          # Flask API backend
│   ├── app.py                        # Flask server + Gemini integration
│   ├── requirements.txt              # Python dependencies
│   ├── .env                          # (gitignored) GEMINI_API_KEY
│   └── ai_test_data_smart_exam.txt   # Sample test data (AI topics)
├── frontend/                         # Next.js frontend
│   ├── package.json                  # Node.js dependencies + scripts
│   ├── next.config.ts                # Next.js configuration
│   ├── tsconfig.json                 # TypeScript configuration
│   ├── postcss.config.mjs            # PostCSS / Tailwind config
│   ├── eslint.config.mjs             # ESLint configuration
│   └── app/
│       ├── layout.tsx                # Root layout (fonts, metadata, providers)
│       ├── page.tsx                   # Main page — all app states (upload → config → analyzing → workspace)
│       ├── globals.css               # Global styles + Tailwind + light/dark CSS vars
│       ├── types.ts                  # TypeScript type definitions
│       ├── mockData.ts               # Sample mock documents for testing
│       ├── components/
│       │   ├── Providers.tsx         # Client wrapper: Theme → Language → Settings providers
│       │   └── SettingsModal.tsx     # Settings modal (theme, language, quiz defaults)
│       ├── context/
│       │   ├── ThemeContext.tsx      # Light/dark theme (persisted to localStorage)
│       │   ├── LanguageContext.tsx   # EN/VI language with t() helper
│       │   └── SettingsContext.tsx   # Default quiz settings (persisted to localStorage)
│       └── i18n/
│           └── translations.ts       # Translation dictionaries (en + vi)
├── overview.md                       # Project memory for AI
├── rules.md                          # Startup rules for AI agents
└── README.md                         # This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.8+** with `pip`
- **Node.js 18+** with `npm`
- A **Google Gemini API key** ([Get one here](https://aistudio.google.com/apikey))

### 1. Backend (Flask API — port 5000)

```bash
cd backend
pip install -r requirements.txt

# Set your Gemini API key in backend/.env:
#   GEMINI_API_KEY=your_key_here

python app.py
# → http://localhost:5000
```

### 2. Frontend (Next.js — port 3000)

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

Open **http://localhost:3000**, upload a `.txt`, `.docx`, or `.pdf` file, configure your quiz settings, and click **Generate**.

---

## 🔌 API Reference

The Flask backend exposes the following endpoints:

### `GET /`
Returns API status and available endpoints.

**Response:**
```json
{
  "status": "ok",
  "message": "AI Quiz Generator API is running...",
  "endpoints": {
    "generate_quiz": "POST /api/generate",
    "grade_short_answer": "POST /api/grade-short-answer"
  }
}
```

### `POST /api/generate`
Generate quiz questions from an uploaded document.

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `file` | File | ✅ | — | `.txt` (UTF-8), `.docx`, or `.pdf` |
| `question_count` | int | ❌ | 10 | 1–30 (clamped) |
| `question_types` | list | ❌ | `["multiple_choice"]` | `multiple_choice`, `fill_in_blank`, `short_answer` |

**Success (200):**
```json
{
  "success": true,
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "question": "What is AI?",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correct_answer": "A",
      "explanation": "..."
    }
  ],
  "total": 1
}
```

### `POST /api/grade-short-answer`
AI-powered grading for short-answer questions.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `question` | string | ✅ | The question text |
| `model_answer` | string | ✅ | The reference/correct answer |
| `user_answer` | string | ✅ | The student's answer |

**Success (200):**
```json
{
  "success": true,
  "score": "correct",
  "feedback": "The student correctly identified..."
}
```

Scores: `"correct"`, `"partial"`, or `"incorrect"`.

---

## ⚙️ Configuration

### Environment Variables

| Variable | Location | Required | Description |
|----------|----------|----------|-------------|
| `GEMINI_API_KEY` | `backend/.env` | ✅ | Your Google Gemini API key |

### App Settings (persisted in browser `localStorage`)

| Setting | Key | Default |
|---------|-----|---------|
| Theme | `segs-theme` | `dark` |
| Language | `segs-language` | `en` |
| Default question count | `segs-defaults` | 20 |
| Default question types | `segs-defaults` | Multiple Choice only |

---

## 🌐 Internationalization (i18n)

The app supports **English** (default) and **Vietnamese**. All UI strings are defined in `frontend/app/i18n/translations.ts` as key-value dictionaries. Translations are accessed via `useLanguage().t(key)` in React components. The language can be toggled in the Settings modal (⚙️ gear icon in header) and is persisted across sessions.

---

## 🧪 Mock Documents

Two pre-loaded sample documents are available for testing without uploading real files:

1. **AI Ethics & Hallucination Mitigation** (`ai-ethics`) — 4 paragraphs, 6 questions including 1 intentional hallucination
2. **Photosynthesis: Light Reactions & Calvin Cycle** (`photosynthesis`) — 4 paragraphs, 6 questions including 1 cross-topic hallucination

---

## 📋 Conventions & Notes

- **Two-server architecture** — Backend (Flask :5000) and frontend (Next.js :3000) run as separate processes. CORS is enabled on Flask.
- **Stateless** — No database. Quiz data exists only in browser memory during a session.
- **No authentication** — Designed for local/personal use.
- **Prompt is strict** — Gemini is instructed to return ONLY a JSON array. The parser handles markdown code fences.
- **Question count clamped** — Values outside 1–30 are silently clamped.
- **Frontend API mapping** — `mapFlaskQuestionToFrontend()` in `page.tsx` converts Flask question format to frontend format.
- **`neo4j_plugins/`** — Contains only `apoc.jar` (Neo4j plugin). Unrelated to this app. Do not delete without asking.

---

## 📄 License

This project is for educational/demonstration purposes.
