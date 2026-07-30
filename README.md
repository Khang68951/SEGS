# SEGS — Quick Start

SEGS generates quizzes from uploaded study material and links accepted questions to exact source quotes. Evidence matching verifies provenance, not factual truth, so educator review is still required.

## Quick Start

### Prerequisites

- Python 3.9+ with `pip`
- Node.js 18+ with `npm`
- A Google Gemini API key

### 1. Start the Flask backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend/.env`:

```dotenv
GEMINI_API_KEY=your_key_here
```

Then run:

```powershell
python app.py
```

The API starts at `http://localhost:5000`.

### 2. Start the Next.js frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`, upload one or more `.txt`, `.docx`, or `.pdf` files, configure the quiz, and generate.

### 3. Verify the project

From the repository root:

```powershell
python -m unittest discover -s backend/tests -v
cd frontend
npm run lint
npm run build
```

Detailed architecture, API behavior, evidence-status semantics, and limitations are documented in `overview.md`; release history is in `CHANGELOG.md`.
