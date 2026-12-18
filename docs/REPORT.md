# TaskMate — Project Report
**Course:** CSE362c / CSE5531 | Fall 2026  
**Domain:** ServiceHub — Education / Academic Productivity  
**Repository:** Student-Task-Manager

## 1. Scope and approved domain
TaskMate supports university students organizing their own academic workload: courses, tasks, exams, study sessions, study plans, and reminders. The project owner confirmed instructor approval for the Education / Academic Productivity domain on 2026-12-18. Attach the written approval or a verifiable reference before final submission.

### Required journeys
- **J1 — Browse/discover:** An authenticated student opens the task workspace, searches by title, filters by status/category/priority/date, and pages through their own tasks. The browser calls `GET /api/tasks`; the API scopes results to the authenticated user.
- **J2 — Create/submit:** The student submits the labeled task form. The browser sends `POST /api/tasks` with a JWT. The server validates the request and optional course ownership, persists through EF Core to SQLite, and returns `201 Created`; the SPA refreshes the task list and dashboard.
- **J3 — Review/update:** The owner reads, edits, changes status, or deletes a task through `GET/PUT/DELETE /api/tasks/{taskId}`. The server enforces ownership; the SPA reflects the returned result.

## 2. System structure
1. **Interface:** Original Full Application SPA in `app/Frontend/index.html`, `app.js`, `theme-init.js`, `tokens.css`, and `styles.css`, served directly at `/`.
2. **HTTP/API:** ASP.NET Core 10 API controllers in `app/backend/TaskMate.Web/Controllers/API/`, JSON contracts, JWT bearer authentication, and controlled `ProblemDetails` errors.
3. **Business logic:** Services, repositories, and domain entities enforce validation, normalization, and owner scoping.
4. **Persistence:** EF Core 10 with SQLite and versioned migrations. Migrations run at startup; the database file is stored on disk.

### Cross-layer J2 trace
`#task-form submit` → `app.js` sends `POST /api/tasks` with Bearer JWT → `TasksController.CreateTask` validates input and course ownership → `TaskService` applies business rules → repository/EF Core writes the SQLite `Tasks` row → API returns `201 Created` → SPA reloads tasks and dashboard and shows confirmation.

## 3. Architecture decisions
- One browser interface only: the original Full Application SPA. The alternative MVC/Razor interface and MVC cookie authentication have been removed.
- Same-origin SPA and API avoid unnecessary CORS configuration and separate frontend deployment.
- JWT bearer authentication protects API routes. Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes.
- SQLite and EF Core migrations provide durable local persistence and reproducible schema setup.
- Assignments are represented as task categories; exams have their own entity and lifecycle.

## 4. API contract and server validation
- `GET /api/tasks`: authenticated, owner-scoped listing with search, filters, and pagination.
- `POST /api/tasks`: authenticated create; validates task fields and linked course ownership; success is `201 Created`.
- `GET/PUT/DELETE /api/tasks/{id}`: owner-scoped read/update/delete; success is `200` for GET/PUT and `204` for DELETE; missing or foreign records return `404`.
- Registration rejects invalid input (`400`) and duplicate accounts (`409`); invalid credentials return `401`; auth rate limiting can return `429`.
- Validation evidence and exact cases are documented in `evidence/http/README.md` and `evidence/validation/README.md`.

## 5. Data and persistence
The database schema is managed by EF Core migrations in `app/backend/TaskMate.Web/Data/Migrations/`. A synthetic seed script is available at `app/database/seed.sql`; do not use real student information in test data. The integration suite includes `Persistence_DataSurvivesHostRestart`, which verifies data using two application hosts against the same SQLite file. The team must still perform and record a clean local setup/restart rehearsal for M5.

## 6. Quality and security
- xUnit integration/unit tests cover positive and negative API flows, authentication, ownership isolation, validation, business rules, password hashing, reminders, study sessions, exams, and study plans.
- Playwright end-to-end tests exercise the original SPA, J1–J3 task lifecycle, supporting views, 375px/1280px layouts, keyboard skip navigation, and labeled forms. The current Playwright configuration runs Chromium, Firefox, and WebKit projects.
- GitHub Actions runs restore, Release build, frontend/browser-test JavaScript syntax checks, the .NET suite, and the cross-browser Playwright suite. The exact candidate commit `3c75fd9d2a7b1ccc9a88b37aa4dc367a12aa52c7` passed CI in [run 50383734015](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50383734015); its [browser evidence artifact](https://api.github.com/repos/mahmoudelsalmy/Student-Task-Manager/actions/artifacts/17265720824/zip) was uploaded successfully. This verifies the repository candidate and hosted automated suite; it does not replace outstanding team-owned local rehearsal, live M4 evidence, administrative approval attachment, and roster/contribution details.
- Security controls include JWT issuer/audience/signature/lifetime validation, production signing-key guard, per-IP auth rate limiting, PBKDF2 password hashing, owner scoping, CSP and response security headers.
- Automated checks are not a substitute for a manual keyboard/accessibility review and redacted HTTP/security evidence. See the evidence folders.

## 7. Diagnosis cases
### M2 — diagnosed and fixed defect
The original SPA attempted to attach listeners to optional controls that were absent from the markup. A null-reference error stopped later event binding, including the keyboard search shortcut. The fix added null-safe listener registration without changing the original UI. See commit `dc9179862d14d4e809146e6599541718d6651d16` and the before/after CI links in `evidence/ui/README.md`.

### M4 — insufficient evidence diagnosis
A user reports that the notifications endpoint returned `200 OK` with an empty inbox. That response alone cannot identify the root cause. Additional evidence is required: task due date/status, notification preferences, reminder schedule/status/idempotency row, current UTC time, and background-worker logs. The investigation steps are in `evidence/quality/README.md`.

## 8. Limitations and next actions
- SQLite is intended for local/single-instance use; production-scale multi-instance hosting would need a server database.
- A manual local setup rehearsal, real screenshots, redacted HTTP/database evidence, and manual accessibility review must be attached.
- Attach the instructor approval reference and complete the real team roster and individual contributions. Manual test execution instructions are in [Manual Test Runbook](MANUAL_TEST_RUNBOOK.md).
- Create/review the slide deck and rehearse each member's cross-layer explanation.
- Do not claim these manual items are complete until the team performs them.

## 9. Team roster and individual contributions
**Pending team confirmation — do not invent names or contributions.**

| Member name | Student ID | Individual contribution | Cross-layer journey explained |
|---|---|---|---|
| To be supplied by team | To be supplied by team | To be confirmed | To be confirmed |


## 10. Evidence index and verification boundary

The implementation and automated checks are documented in the repository. Manual evidence must be produced by the team on its own machine and must not be inferred from automated CI:
- [Final submission gate](FINAL_SUBMISSION_CHECKLIST.md)
- [Manual test runbook](MANUAL_TEST_RUNBOOK.md)
- [Local setup and restart records](../evidence/quality/)
- [HTTP traces](../evidence/http/)
- [Validation matrix](../evidence/validation/)
- [Accessibility observations](../evidence/ui/)
- [Security observations](../evidence/security/)

The report's roster table remains intentionally unfilled until the team confirms the actual member names, student IDs, and contributions. The instructor approval statement is confirmed by the project owner; attach the actual approval message/document or a verifiable reference before submission.
