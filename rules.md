# ⚠️ RULES — READ THIS FIRST

## Mandatory Startup Instruction

**Before doing ANYTHING else in this project**, you MUST read the file `overview.md` located in the project root:

```
d:\university\CodeCatalyst\Test\overview.md
```

This file contains the project overview — architecture, tech stack, file descriptions, conventions, and known limitations. Use it for orientation, then verify behavior against the code and tests.

## Core Rules

1. **Always read `overview.md` first** — no exceptions. It is the primary orientation document; code and automated tests are authoritative for behavior.
2. **English is the default UI language** — Vietnamese is supported through `translations.ts`; keep both dictionaries complete when changing translated text.
3. **Environment variables** — the app requires `GEMINI_API_KEY`. Never commit this key. Create/use a `.env` file.
4. **Python backend** — use Flask conventions. The entry point is `backend/app.py`. Run with `cd backend && python app.py`.
5. **Question count is clamped 1–30** — the API enforces this range. Do not suggest exceeding it.
6. **File uploads support `.txt`, `.docx`, `.pdf`** — the backend accepts UTF-8 `.txt` files, `.docx` (Word), and `.pdf` files.
7. **Gemini model** — the app uses `gemini-3.5-flash`. Do not change the model without reviewing the generation contract and verification tests.
8. **Never fabricate trust signals** — do not invent citations, default unknown output to verified, or claim hallucinations are eliminated. `evidence_linked` means the schema passed and exact quotes matched source segments; it does not prove source truth or semantic entailment.
9. **Significant changes** — update `overview.md` and `CHANGELOG.md` for behavior, architecture, dependencies, or files. Keep the root `README.md` limited to Quick Start instructions and update it whenever setup or verification commands change.
