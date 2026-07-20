# ⚠️ RULES — READ THIS FIRST

## Mandatory Startup Instruction

**Before doing ANYTHING else in this project**, you MUST read the file `overview.md` located in the project root:

```
d:\university\CodeCatalyst\Test\overview.md
```

This file contains a complete project overview — architecture, tech stack, file descriptions, conventions, and known quirks. It serves as your project memory so you can understand the entire codebase without reading every individual file.

## Core Rules

1. **Always read `overview.md` first** — no exceptions. This is your single source of truth for the project structure and conventions.
2. **All UI text is in English** — do not change the language of the interface unless explicitly asked.
3. **Environment variables** — the app requires `GEMINI_API_KEY`. Never commit this key. Create/use a `.env` file.
4. **Python backend** — use Flask conventions. The entry point is `backend/app.py`. Run with `cd backend && python app.py`.
5. **Question count is clamped 1–30** — the API enforces this range. Do not suggest exceeding it.
6. **File uploads support `.txt`, `.docx`, `.pdf`** — the backend accepts UTF-8 `.txt` files, `.docx` (Word), and `.pdf` files.
7. **Gemini model** — the app uses `gemini-3.5-flash`. Do not change the model without updating the prompt logic (the prompt is tuned for this model family).
8. **`neo4j_plugins/` folder** — contains only `apoc.jar` (Neo4j plugin). It is not related to the main Flask app. Do not delete it unless the user confirms.
9. **After reading `overview.md`**, update it if you make significant changes to the project (new files, changed architecture, new dependencies, etc.).
10. **Updating README.md**, in this project, only the "Quick Start" should be included in readme.md and anything that change this should be updated.
