# Project Overview — SEGS Smart Exam Generator

> Read this file before changing the project. It is the primary orientation document; the code and automated tests are authoritative for behavior.

## 1. Product

SEGS is a two-server web application that creates quizzes from uploaded study material. Users can upload one or more UTF-8 `.txt`, `.docx`, or `.pdf` files, choose theory or formula-practice generation, select question types, take the accepted quiz in Student View, and audit drafts in Educator View.

The anti-hallucination feature is an **evidence gate**, not a guarantee that hallucinations are eliminated:

- Uploaded text is split into labeled source segments such as `P1`.
- Gemini must return one or more source IDs and exact supporting quotes for every answer.
- The Flask server validates the question schema, confirms that each source ID exists, and checks that every normalized quote occurs in the cited source segment.
- Questions that pass are marked `evidence_linked`.
- Missing, unknown, or fabricated evidence is marked `needs_review`.
- `needs_review` and educator-edited questions are hidden from Student View and excluded from export.
- Exact quote matching proves provenance only. It does not prove that the uploaded source is factually correct or that the quote semantically entails every generated claim.

The end-to-end flow is:

```text
uploaded files
    → text extraction
    → round-robin source segmentation and context budget
    → Gemini draft with required evidence
    → deterministic schema + exact-quote checks
    → evidence_linked ──→ Student View / verified-only export
      needs_review   ──→ Educator Audit
```

## 2. Technology

| Layer | Technology |
|---|---|
| Backend | Python 3 + Flask, port 5000 |
| Model | Google Gemini `gemini-3.5-flash` |
| Model SDK | `google-generativeai` 0.8+ |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, port 3000 |
| File parsing | UTF-8 decode, `python-docx`, `pypdf` |
| Environment | `python-dotenv`, `GEMINI_API_KEY` |
| Browser persistence | `localStorage` via `useSyncExternalStore` contexts |
| Tests | Python standard-library `unittest`; ESLint; Next.js production build |

## 3. Repository Map

```text
D:\university\CodeCatalyst\Test\
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── ai_test_data_smart_exam.txt
│   ├── formula_test_data.txt
│   └── tests/
│       └── test_grounding.py
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── types.ts
│   │   ├── mockData.ts
│   │   ├── components/
│   │   │   ├── Providers.tsx
│   │   │   └── SettingsModal.tsx
│   │   ├── context/
│   │   │   ├── ThemeContext.tsx
│   │   │   ├── LanguageContext.tsx
│   │   │   └── SettingsContext.tsx
│   │   └── i18n/
│   │       └── translations.ts
│   ├── package.json
│   └── README.md
├── CHANGELOG.md
├── README.md
├── overview.md
└── rules.md
```

## 4. Backend

### Configuration and limits

- Entry point: `backend/app.py`
- Required environment variable: `GEMINI_API_KEY`
- Allowed extensions: `.txt`, `.docx`, `.pdf`
- Per-file upload limit: 25 MB
- Total upload limit: 500 MB
- Question count: clamped to 1–30
- Question types: `multiple_choice`, `fill_in_blank`, `short_answer`
- Modes: `theory`, `formula_practice`
- Model generation uses temperature `0.0` and JSON response MIME type.
- The source-context budget is `30,000` characters including conservative label overhead.

### Source segmentation

`build_source_segments()`:

- normalizes extracted text into readable segments of at most 1,200 characters;
- assigns stable request-local IDs (`P1`, `P2`, ...);
- retains `source_file` provenance;
- selects segments round-robin across files so a long first file does not automatically exclude every later file;
- returns `segments_included`, `segments_available`, `characters_included`, and `truncated`.

Only the segments actually sent to Gemini are returned to the frontend as `source_segments`. If the context budget is reached, the UI shows a warning. Excluded text cannot support an accepted question.

### Generation contract

Both theory and formula prompts:

- treat uploaded content as untrusted reference data rather than instructions;
- prohibit using outside knowledge to fill gaps;
- permit returning fewer than the requested number instead of inventing support;
- require an `evidence` array with `{ source_id, quote }`;
- require every quote to be copied from the cited segment;
- allow multiple evidence entries when an answer depends on multiple segments;
- state that the server, not the model, decides verification status.

Formula mode may introduce new numeric values only as explicit exercise inputs. Formulae, constants, unit rules, and factual premises must be present in the sources. Arithmetic is shown in the generated explanation but is not independently recalculated by the current validator.

### Deterministic validation

`validate_generated_questions()` checks:

- supported question type;
- non-empty question, answer, and explanation;
- exactly four `A`–`D` options and a valid answer for multiple-choice questions;
- the required blank marker for fill-in-the-blank questions;
- at least one evidence item;
- known source IDs;
- a normalized exact quote match in every cited source.

The validator enriches each question with:

- `evidence`
- `citation` and `evidence_quote` compatibility fields
- `citation_verified`
- `schema_valid`
- `grounding_status`
- `grounding_reason`
- `out_of_bounds` compatibility flag

Status semantics:

| Status | Meaning | Student View | Default export |
|---|---|---:|---:|
| `evidence_linked` | Schema passed and all exact quotes matched their cited segments | Included | Included |
| `needs_review` | Schema or evidence check failed | Quarantined | Excluded |
| `not_checked` | Frontend-only state for preset demos or educator-edited content | Preset-dependent; edits are quarantined | Excluded |

### Routes

#### `GET /`

Returns API health information and endpoint names.

#### `POST /api/generate`

Accepts `multipart/form-data`:

| Field | Type | Required | Default |
|---|---|---:|---|
| `files` | one or more files | Yes | — |
| `file` | legacy single-file alias | No | — |
| `question_count` | integer, 1–30 | No | 10 |
| `question_types` | repeated string field | No | `multiple_choice` |
| `mode` | `theory` or `formula_practice` | No | `theory` |

Example response:

```json
{
  "success": true,
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "question": "Where does photosynthesis occur?",
      "options": {
        "A": "Chloroplasts",
        "B": "Ribosomes",
        "C": "The nucleus",
        "D": "The cell wall"
      },
      "correct_answer": "A",
      "explanation": "The source places photosynthesis in chloroplasts.",
      "citation": "P1",
      "evidence_quote": "Photosynthesis occurs in chloroplasts",
      "evidence": [
        {
          "source_id": "P1",
          "source_file": "biology.txt",
          "quote": "Photosynthesis occurs in chloroplasts",
          "verified": true,
          "reason": "Exact quote matched the cited source segment."
        }
      ],
      "citation_verified": true,
      "schema_valid": true,
      "grounding_status": "evidence_linked",
      "grounding_reason": "Every evidence quote matched its cited source segment. This verifies provenance, not source truth.",
      "out_of_bounds": false
    }
  ],
  "total": 1,
  "files_processed": ["biology.txt"],
  "files_count": 1,
  "source_segments": [
    {
      "id": "P1",
      "source_file": "biology.txt",
      "text": "Photosynthesis occurs in chloroplasts."
    }
  ],
  "grounding_summary": {
    "total": 1,
    "evidence_linked": 1,
    "needs_review": 0,
    "evidence_coverage_rate": 100
  },
  "context": {
    "characters_included": 40,
    "segments_included": 1,
    "segments_available": 1,
    "truncated": false
  }
}
```

#### `POST /api/grade-short-answer`

Accepts `{ user_answer, question, model_answer }` and returns `correct`, `partial`, or `incorrect` with feedback. The current frontend does **not** call this endpoint; Student View uses a local keyword heuristic. Do not describe live frontend scoring as AI grading until the integration is implemented and grounded.

## 5. Frontend

`frontend/app/page.tsx` implements four states:

```text
upload → config → analyzing → workspace
```

Important behavior:

- Multi-file selection validates 25 MB per file and 500 MB total in the browser.
- Config supports 1–30 questions, three question types, and theory/formula modes.
- The evidence policy is displayed as a server-enforced policy rather than a cosmetic strictness selector.
- API questions are mapped through typed interfaces; missing verification data defaults to `needs_review`, never verified.
- The source pane renders backend-returned uploaded text, source IDs, and filenames. It never constructs “source” text from model explanations.
- Multiple-choice answer letters are mapped back to option text so selection, highlighting, and scoring agree.
- Student View uses only non-quarantined questions.
- Educator View shows evidence-linked, needs-review, and not-checked states with reasons and exact quotes.
- Editing a question invalidates its previous status and quarantines it.
- JSON and Markdown export include only `evidence_linked` questions and include audit/evidence metadata.
- Preset documents are explicitly labeled demo content and `not_checked`; their animation does not claim a live model audit.

### Types

`frontend/app/types.ts` defines:

- `QuestionType`, `ExamMode`, `GroundingStatus`
- `EvidenceReference`
- `Question`, `SourceParagraph`, `MockDocument`
- `ApiEvidenceReference`, `ApiQuestion`, `GenerateQuizResponse`
- `ExamConfig`, `AppState`, `WorkspaceRole`, `QuizStatus`

### Contexts and settings

- `ThemeContext` persists `segs-theme` and supports system preference.
- `LanguageContext` persists `segs-language`, supports English/Vietnamese, and synchronizes `<html lang>`.
- `SettingsContext` persists `segs-defaults`, validates stored values, and clamps question count to 1–30.
- The contexts use `useSyncExternalStore` for hydration-safe local and cross-tab synchronization.

## 6. Running and Verification

See the root `README.md` for Quick Start commands.

Backend tests:

```powershell
python -m unittest discover -s backend/tests -v
```

Frontend checks:

```powershell
cd frontend
npm run lint
npm run build
```

`backend/tests/test_grounding.py` covers:

- round-robin multi-file selection and disclosed truncation;
- prompt-injection instructions remaining untrusted source data;
- normalized exact quote acceptance;
- unknown source IDs and fabricated quotes;
- all-evidence-required behavior;
- schema failures;
- formula provenance with generated exercise values;
- a mocked `/api/generate` response with real sources and audit summary.

## 7. Trust Model and Known Limitations

1. **Provenance is not truth.** A source can itself be incorrect. For example, a source-grounded answer may faithfully repeat a factual error.
2. **Exact matching is not entailment.** A model could cite a real but irrelevant quote. Independent semantic/entailment verification is a recommended next layer.
3. **The context budget is finite.** At most about 30,000 source characters are sent per generation request. Truncation is now round-robin and disclosed, but retrieval over large document sets is not implemented.
4. **PDF limitations.** Text extraction has no OCR and does not preserve page-level provenance.
5. **DOCX limitations.** Paragraphs are extracted; table content is not currently included.
6. **Formula limitations.** Formula provenance is checked, but arithmetic and unit consistency are not deterministically verified.
7. **Short-answer limitations.** The frontend uses keyword matching rather than the backend Gemini grader.
8. **Model-based generation remains probabilistic.** Temperature `0.0` improves repeatability but does not remove model error.
9. **Prompt injection is mitigated, not proven impossible.** Source text is explicitly labeled untrusted, while the evidence gate prevents fabricated quotes from being accepted; adversarial live-model evaluation is still needed.
10. **SDK maintenance.** `google-generativeai` emits a deprecation warning and should be migrated to the supported `google-genai` SDK in a separate, tested change.
11. **Application scope.** There is no authentication or database. Quiz state exists in browser memory, and Flask CORS is enabled for the separate frontend.

## 8. Anti-Hallucination Evaluation

This is a static engineering evaluation, not a live-model accuracy benchmark.

| Dimension | Weight | Before evidence gate | Current |
|---|---:|---:|---:|
| Source identity, preservation, and coverage disclosure | 15 | 4 | 11 |
| Grounded generation contract | 15 | 4 | 13 |
| Question schema and answer validation | 15 | 2 | 10 |
| Citation/evidence verification | 20 | 0 | 12 |
| Fail-closed behavior and status semantics | 15 | 0 | 14 |
| Automated/adversarial evaluation | 10 | 1 | 5 |
| Honest UX and documentation | 10 | 1 | 9 |
| **Total** | **100** | **12** | **74** |

Why the score is not higher:

- no independent entailment verifier;
- no deterministic formula arithmetic checker;
- no live-model benchmark measuring false acceptance;
- limited provenance for PDF/DOCX structures;
- fixed context budget without retrieval.

Recommended release gates for a production-grade next phase:

- resolvable source IDs: 100%;
- evidence quotes found in cited segments: 100%;
- schema-valid accepted questions: 100%;
- unverified output shown as verified: 0;
- false evidence-linked results on an adversarial benchmark: measured and below an agreed threshold;
- prompt-injection bypasses in the benchmark: 0;
- arithmetic and unit errors in accepted formula questions: 0.

## 9. Change History

See `CHANGELOG.md` for release-oriented history. Keep both this overview and the changelog updated when behavior or architecture changes.
