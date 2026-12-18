# TaskMate — Project Report (CSE362c / CSE5531 | Fall 2026)

## 1. Scope
TaskMate is a ServiceHub web application in the **Education / Academic Productivity** domain for university students to manage courses, tasks, exams, study plans, focus sessions, and reminders in one place.

- **J1 — Browse or discover:** Authenticated students use the main workspace on `/` (`#task-list`), search by title (`/` shortcut), filter by status/category/priority, and paginate through their own tasks (`GET /api/tasks`).
- **J2 — Create or submit:** Students submit `#task-form` (title, description, due date, priority, status, category, optional course); the server validates inputs and course ownership before persisting to SQLite (`POST /api/tasks`).
- **J3 — Review or update:** Authenticated task owners open, edit, progress status (via `#task-list` or Kanban board `data-view="kanban"`), or delete their tasks (`GET`/`PUT`/`DELETE /api/tasks/{id}`).

See [PROJECT_SCOPE.md](PROJECT_SCOPE.md) for full in-scope and out-of-scope boundaries.

## 2. System Structure (Cross-Layer Architecture)
1. **Interface Layer (`app/Frontend/`):** Full Application SPA (`index.html`, `app.js`, `theme-init.js`, `tokens.css`, `styles.css`) served directly at `/` with semantic landmarks, labeled dialogs, and responsive layouts.
2. **HTTP / Controller Layer (`app/backend/TaskMate.Web/Controllers/API/`):** REST API controllers (JWT bearer auth) returning `ProblemDetails` on invalid input.
3. **Service & Domain Layer (`Services/`, `Domain/`, `Contracts/`):** `TaskService`, `AuthService`, `StudySessionService`, `ReminderProcessor`, and `PasswordHasher` enforce business rules, text normalization, UTC timestamp validation, and owner scoping.
4. **Data & Persistence Layer (`Data/`, `Repositories/`, `app/database/`):** `TaskMateDbContext` (EF Core 10 + SQLite) with versioned migrations (`Data/Migrations/`), `schema.sql`, and `seed.sql`.

### Complete Cross-Layer Journey (J2 Example)
`Browser form submit (#task-form)` → `app.js fetch("POST /api/tasks", Bearer JWT)` → `TasksController.CreateTask` validates `UserId` & `CourseId` ownership → `TaskService.CreateTaskAsync` trims text & sets UTC timestamps → `TaskRepository` persists to SQLite `Tasks` table → `201 Created` JSON response → `app.js` updates `#task-list`, dashboard totals, and `#toast`.

## 3. Key Architectural Decisions
- **ASP.NET Core 10 MVC + Web API + SQLite:** Single-process local deployment with EF Core migrations (`Database.Migrate()`) at startup, avoiding external database setup friction while guaranteeing disk persistence.
- **Dual Auth Separation:** MVC routes use `HttpOnly` cookie authentication (`MvcAuthDefaults.CookieScheme`), while `/api/*` endpoints require explicit `Bearer` JWT tokens.
- **Vanilla JS Modules:** Kept zero-dependency ES modules (`mvc-*.js`) rather than introducing a SPA build toolchain, simplifying local setup and CI syntax checks (`node --check`).
- **Exams vs. Assignments:** Assignments use `TaskCategory.Assignment` on `Tasks`; `Exams` are a separate entity because scheduled UTC time, duration, location, and 24h/1h reminders differ from task status lifecycles.

## 4. API & Server-Side Validation
All `/api/*` endpoints use `camelCase` JSON and RFC 7807 `ProblemDetails`. Key server-side validations:
- `GET /api/tasks`: `page >= 1`, `1 <= pageSize <= 100`, `search.Length <= 120`, valid enum filters, `dueFrom <= dueThrough`.
- `POST/PUT /api/tasks`: validates `CourseId` ownership (`400 Bad Request` if foreign); missing/foreign `taskId` returns `404 Not Found`.
- `POST /api/auth/register`: rejects blank name, invalid email, short password (`400`), and duplicate email (`409 Conflict`).
- `POST /api/study/sessions`: enforces UTC instants, 1–240 min bounds, no future sessions, and owned `CourseId`/`TaskId`.

Full contract details: [evidence/http/README.md](../evidence/http/README.md) and [evidence/validation/README.md](../evidence/validation/README.md).

## 5. Data & Persistence
- **Schema:** 11 tables in `app/database/schema.sql` managed by 8 EF Core migrations.
- **Reproducible Seed:** `app/database/seed.sql` provides synthetic demo accounts (`demo.student@example.edu`, `peer.student@example.edu`), courses, tasks, an exam, a study goal, a study session, and notification preferences.
- **Restart Survival:** Verified by `ApiIntegrationTests.Persistence_DataSurvivesHostRestart`, which creates records in one `WebApplicationFactory<Program>` host, disposes it, boots a second host against the same SQLite file, and verifies the stored task and course link.

## 6. Quality & Security Verification
- **xUnit Suite (`app/tests/TaskMate.Api.Tests/`):** Covers positive flows, negative validation (`400`/`401`/`404`/`409`), business rules (course deletion unlinks tasks; study-plan blocks excluded from study summaries; completed tasks suppress reminders), password hashing, and cross-user isolation.
- **Playwright E2E Suite (`app/tests/TaskMate.Browser.Tests/`):** Covers registration/login/logout, J1–J3 task lifecycle, Kanban, Calendar, Courses, Exams, Study Planner, Focus Timer, Notifications, responsive layouts (`375x812`, `390x844`, `1280x800`), `/` keyboard shortcut, and zero console `pageerror`s.
- **Security Controls:** PBKDF2-HMAC-SHA256 (600,000 iterations), per-IP rate limiting on `/api/auth/*`, Production JWT secret guard, `HttpOnly`/`SameSite=Lax` cookies, local `returnUrl` validation, CSP/security headers, and strict `UserId` scoping.

See [evidence/quality/README.md](../evidence/quality/README.md) and [evidence/security/README.md](../evidence/security/README.md).

## 7. Diagnosis Cases
- **M2 Before/After Defect (current Full Application):** The original SPA's `bindEvents()` attempted to register listeners on optional plan-block controls that are not present in the original root markup. The first missing element caused a null-reference exception and prevented later listeners (including the `/` search shortcut) from being registered. Before: CI run [50330889050](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50330889050) reported browser E2E failures. Fix: commit [dc9179862d14d4e809146e6599541718d6651d16](https://github.com/mahmoudelsalmy/Student-Task-Manager/commit/dc9179862d14d4e809146e6599541718d6651d16) guards optional listener targets without changing the original HTML/CSS. After: browser E2E passed in [50332762894](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50332762894) and subsequent run [50333360158](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50333360158). See [evidence/ui/README.md](../evidence/ui/README.md).
- **M4 Insufficient-Evidence Diagnosis:** Empty `GET /api/notifications` (`200 OK`) report where HTTP status alone cannot distinguish between unscheduled/future `ScheduledAtUtc`, `Completed`-task suppression, disabled `NotificationPreferences`, or worker failure — requires inspecting `Reminders`, `Tasks`, `NotificationPreferences`, and `ReminderBackgroundService` logs. See [evidence/quality/README.md](../evidence/quality/README.md).

## 8. Limitations & Open Defects
- **Local Windows Application Control (`0x800711C7`):** Blocks executing compiled `.NET` test assemblies directly from `D:\` in the local Windows sandbox (`dotnet build` succeeds; GitHub Actions CI runs the full `.NET` + Playwright suite).
- **Future Backlog (out of M5 scope):** Task subtasks, recurrence, file attachments, richer analytics charts, profile/settings page, and automated DB backup/restore.

## 9. Individual Contributions
> **Team Action Required:** The roster and contribution rows below are placeholders, not confirmed team information. Replace them with the actual team members, IDs, and verified contributions. Do not submit this report with placeholders.

| Member Name | Student ID | Primary Responsibilities & Verified Commits |
|---|---|---|
| *(Member 1)* | *(ID)* | *(e.g., Backend API, Auth/Security, EF Core Migrations)* |
| *(Member 2)* | *(ID)* | *(e.g., MVC Views, Frontend JS Modules, Responsive UI)* |
| *(Member 3)* | *(ID)* | *(e.g., Tests, Evidence Folders, Report & Presentation)* |
