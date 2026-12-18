# Development Plan and Evidence

Follow official course announcements for exact dates and any updated requirements.

## M0 — Approved scope and setup

- [ ] Obtain and attach the instructor's actual approval for the Education / Academic Productivity domain; the scope document is a proposal, not proof of approval.
- [ ] Add confirmed team roster (fill in `docs/REPORT.md` Section 9)
- [x] Confirm all members can access this repository
- [x] Add one-page scope and README summary (`docs/PROJECT_SCOPE.md`, `README.md`)
- [x] Define J1, J2, and J3 (`docs/PROJECT_SCOPE.md`, `README.md`)

## M1 — Interface and interaction plan

- [x] Create responsive page layouts (`app/Frontend/tokens.css`, `mvc.css`, `styles.css`)
- [x] Add labeled forms and keyboard-accessible controls (`app/backend/TaskMate.Web/Views/`, `evidence/ui/README.md`)
- [x] Document client-side state and events (`docs/INTERACTION_STATE_PLAN.md`)
- [x] Maintain meaningful repository history (`git log`)

## M2 — Client interaction

- [x] Implement event → state → derived data → rendered interface (`app/Frontend/mvc-*.js`)
- [x] Keep JavaScript responsibilities modular (`docs/INTERACTION_STATE_PLAN.md`)
- [x] Diagnose and fix one defect with before/after evidence (`evidence/ui/README.md`)

## M3 — Browser/server integration

- [x] Implement correct HTTP routes, methods, and status codes (`evidence/http/README.md`)
- [x] Add server-side validation (`evidence/validation/README.md`)
- [x] Persist data in SQLite via EF Core (`app/database/schema.sql`, `app/database/seed.sql`)
- [x] Verify data survives application restart (`ApiIntegrationTests.Persistence_DataSurvivesHostRestart`)
- [x] Demonstrate one complete end-to-end journey (`docs/REPORT.md` Section 2)

## M4 — Quality and security

- [x] Positive and negative tests (`app/tests/TaskMate.Api.Tests/`)
- [x] Business-rule test (`evidence/quality/README.md`)
- [x] Accessibility and compatibility checks (`app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js`, `evidence/ui/README.md`)
- [x] Regression evidence (`.github/workflows/taskmate-ci.yml`, `evidence/quality/README.md`)
- [x] Verify authentication, authorization, and ownership controls (`evidence/security/README.md`)
- [x] Document one insufficient-evidence diagnosis and evidence still needed (`evidence/quality/README.md`)
- [x] List open defects and next actions (`evidence/quality/README.md`, `docs/REPORT.md`)

## M5 — Final submission readiness

- [ ] Tag final version and record tag/hash in `docs/PRESENTATION.md`
- [ ] Perform and record a clean local setup rehearsal from a fresh checkout using the documented commands; hosted CI is not a substitute for this local evidence.
- [x] Reproduce J1, J2, and J3 (`taskmate.e2e.spec.js`, `docs/PRESENTATION.md`)
- [ ] Capture and attach real UI screenshots, redacted HTTP request/response traces, validation outcomes, database before/after and restart proof, and security test results. The README files currently describe the evidence plan and automated coverage; they are not substitutes for captured artifacts.
- [ ] Review and finalize report after adding the real team roster, individual contributions, domain approval reference, and captured evidence.
- [ ] Create and review the actual presentation slide deck; `docs/PRESENTATION.md` currently contains the slide outline and demo script, not the final slide file.
- [ ] Ensure every member can explain their contribution and one cross-layer journey

## Evidence folders

- `evidence/ui/`
- `evidence/http/`
- `evidence/validation/`
- `evidence/quality/`
- `evidence/security/`
