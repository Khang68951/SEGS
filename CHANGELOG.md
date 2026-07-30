# Changelog

All notable project changes are recorded here.

## 2026-07-30

### Added

- Evidence-gated generation contract requiring one or more `{ source_id, quote }` references per question.
- Real source segmentation with request-local IDs, filename provenance, round-robin multi-file selection, and disclosed context truncation.
- Deterministic server-side question schema, citation-ID, and normalized exact-quote validation.
- Per-question `evidence_linked` / `needs_review` audit status, reason, evidence details, and response-level grounding summary.
- Real `source_segments` and context metadata in `POST /api/generate`.
- Fail-closed Student View and evidence-linked-only JSON/Markdown export.
- Exact evidence excerpts and source navigation in Student and Educator views.
- Nine backend unit/endpoint tests covering evidence acceptance, rejection, prompt injection, formula provenance, multi-file fairness, and the API response.
- Standalone `CHANGELOG.md`.

### Changed

- Replaced fabricated frontend citation fallbacks and circular explanation-as-source content with backend-returned source text.
- Replaced absolute “eliminate hallucinations” and “100% aligned” claims with precise provenance language and limitations.
- Replaced the cosmetic strictness chooser with one enforced evidence policy.
- Set Gemini generation temperature to `0.0` and requested JSON response MIME type.
- Preset document analysis is now explicitly labeled as a demo rather than a live model audit.
- Educator edits invalidate prior evidence status and quarantine the changed question.
- Browser settings contexts now use hydration-safe external-store subscriptions; language changes also update `<html lang>`.
- Root `README.md` now follows the project rule to contain only Quick Start guidance.
- Replaced the generic Create Next App frontend README with project-specific instructions.

### Fixed

- Generated multiple-choice answers such as `"A"` are mapped to their option text before frontend scoring and highlighting.
- Unknown API verification data now defaults to review instead of verified.
- Duplicate mock analysis timers were removed.
- Empty question-type selection is blocked before generation.
- Zero-question score rendering no longer produces `NaN`.
- JSON export no longer formats `P1` as `[PP1]`.
- Upload-limit and minimum-question UI copy now matches the implemented 25 MB / 500 MB and 1-question limits.
- Frontend lint errors in persisted contexts and the main page were resolved.

### Verification

- `python -m unittest discover -s backend/tests -v` — 9 passed.
- `npm run lint` — passed.
- `npm run build` — passed.

### Known limitations

- Exact quote matching verifies provenance, not semantic entailment or source truth.
- Formula arithmetic and unit consistency are not independently checked.
- The 30,000-character context budget is disclosed but retrieval is not implemented.
- PDF OCR/page-level provenance and DOCX table extraction are not implemented.
- The deprecated `google-generativeai` SDK remains in use pending a separate migration.

## 2026-07-21

### Added

- Theory and Formula Practice modes across backend, configuration UI, persisted settings, and translations.
- Formula practice fixture with 38 formula examples.
- Multi-file upload with backward-compatible single-file support.
- 25 MB per-file and 500 MB total upload validation.

## 2026-07-20

### Added

- Initial Flask API and Next.js application.
- Multiple-choice, fill-in-the-blank, and short-answer question types.
- Student and Educator workspace views.
- Theme, English/Vietnamese language, and persisted default settings.
- PDF, DOCX, and TXT extraction.
- Mock AI-ethics and photosynthesis documents.
