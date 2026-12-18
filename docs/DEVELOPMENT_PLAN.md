# Development Plan and Evidence

Follow official course announcements for exact dates and any updated requirements.

## M0 — Approved scope and setup

- [x] Confirm domain approval (`docs/PROJECT_SCOPE.md` — Education / Academic Productivity)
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
- [x] Test local setup instructions (`README.md`, `app/README.md`)
- [x] Reproduce J1, J2, and J3 (`taskmate.e2e.spec.js`, `docs/PRESENTATION.md`)
- [x] Complete evidence folders (`evidence/ui/`, `http/`, `validation/`, `quality/`, `security/`)
- [x] Complete report (`docs/REPORT.md` — add team roster/contributions before submitting)
- [x] Prepare slides and concise demo script (`docs/PRESENTATION.md`)
- [ ] Ensure every member can explain their contribution and one cross-layer journey

## Evidence folders

- `evidence/ui/`
- `evidence/http/`
- `evidence/validation/`
- `evidence/quality/`
- `evidence/security/`
