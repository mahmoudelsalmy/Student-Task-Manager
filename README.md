# TaskMate

TaskMate is a student productivity application for managing academic tasks, courses, exams, deadlines, and study time.

The application is hosted by **ASP.NET Core 10 Web API** and serves the **Full Application SPA** (`app/Frontend/index.html`, `app/Frontend/app.js`, `app/Frontend/styles.css`) directly at `/` (with `/legacy` mapped to the same entry point for compatibility).

## Features

- Account registration and sign-in with an MVC authentication cookie and JWT bearer authentication for API requests.
- User-scoped task management with create, edit, delete, status updates, title search, filters, and pagination.
- Course management and optional task-course relationships.
- Exam scheduling with course, date/time, duration, location, and notes.
- Dashboard totals for tasks, completion, upcoming deadlines, and overdue work.
- Monthly calendar combining task deadlines and exams.
- Kanban board with persisted task status updates.
- Seven-day study planner with deadlines, suggested study minutes, and saved study blocks linked to courses or tasks.
- Pomodoro focus timer, completed-session history, weekly/monthly study totals, and editable weekly study goals.
- Light/dark theme preference, responsive layouts, and a retained legacy interface at `/legacy`.

## Technology

- .NET 10 / ASP.NET Core MVC and Web API
- Entity Framework Core 10 with SQLite
- JWT bearer authentication plus a separate MVC cookie
- HTML, CSS, and vanilla JavaScript
- xUnit integration tests and Playwright browser end-to-end tests

## User journeys (J1–J3)

- **J1 — Browse or discover:** Authenticated students use the main workspace on `/` (`#task-list`), press `/` to focus `#task-search`, and filter by status, category, or priority (`GET /api/tasks`). Only records owned by the signed-in user are returned.
- **J2 — Create or submit:** Students click **New task** (`#add-task-top`), fill the labeled `#task-form`, and submit (`POST /api/tasks`). The server validates required fields, enum values, and optional `courseId` ownership before persisting to SQLite (`201 Created`) and updating the UI.
- **J3 — Review or update:** Task owners edit, delete, or progress a task's status directly in the task list or in the **Kanban board** (`data-view="kanban"`) (`GET`/`PUT`/`DELETE /api/tasks/{id}`). Cross-user access is blocked (`404 Not Found`).

## Run locally

Requirements: .NET SDK 10.0 or later.

From `app/`:

```powershell
dotnet restore TaskMate.slnx
dotnet run --project backend/TaskMate.Web/TaskMate.Web.csproj
```

The default launch profile listens at `http://localhost:5117`. The application applies EF Core migrations on startup and creates its SQLite database under `backend/TaskMate.Web/App_Data/`.

Production requires a unique JWT signing key of at least 32 bytes and an explicit `AllowedHosts` value. Configure secrets through environment variables; never commit production secrets. See [app/README.md](app/README.md) for configuration, API routes, migrations, backups, and Docker deployment.

## Test

From `app/`, run the .NET unit and integration suite:

```powershell
dotnet test TaskMate.slnx --configuration Release
```

Run the Playwright suite from `app/tests/TaskMate.Browser.Tests/`:

```powershell
npm install
npx playwright install chromium
npm test
```

GitHub Actions runs restore, build, JavaScript syntax checks, the .NET suite, and Chromium browser tests. Browser coverage includes registration/logout, task/course/exam workflows, calendar filtering, Kanban updates, linked study blocks, weekly goals, focus timer persistence, protected MVC routes, and legacy/API availability.

## Repository map

- `app/backend/TaskMate.Web/` — MVC host, API controllers, contracts, data model, services, repositories, and migrations.
- `app/Frontend/` — the original Full Application SPA served at `/`, plus shared frontend assets.
- `app/tests/TaskMate.Api.Tests/` — xUnit unit and API integration tests.
- `app/tests/TaskMate.Browser.Tests/` — Playwright end-to-end tests.
- `app/database/schema.sql` — SQL for a fresh SQLite database at the latest migration.
- `app/database/seed.sql` — Reproducible synthetic sample data (`demo.student@example.edu` / `DemoStudent!2026`).
- `docs/` — [Project Scope](docs/PROJECT_SCOPE.md), [Interaction & State Plan](docs/INTERACTION_STATE_PLAN.md), [Project Report](docs/REPORT.md), [Presentation & Demo Script](docs/PRESENTATION.md), [Audit & Roadmap](docs/AUDIT_AND_ROADMAP.md), and [Development Plan](docs/DEVELOPMENT_PLAN.md).
- `evidence/` — Organized verification evidence: [UI](evidence/ui/README.md), [HTTP](evidence/http/README.md), [Validation](evidence/validation/README.md), [Quality](evidence/quality/README.md), and [Security](evidence/security/README.md).

## Reproducible sample data

After the database is created (or initialized with `app/database/schema.sql`), load synthetic sample records with:

```powershell
sqlite3 app/backend/TaskMate.Web/App_Data/taskmate.db ".read app/database/seed.sql"
```

## Current limitations

Task subtasks/recurrence/attachments, richer dashboard analytics, profile/settings pages, automated backup/restore, and a production deployment smoke test are not implemented. In-app task/exam reminders and the notification inbox are implemented. SQLite is intended for local use or a single application instance. No production deployment has been verified.

## License

No license has been selected for this repository yet.
