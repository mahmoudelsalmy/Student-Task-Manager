# TaskMate

TaskMate is a student productivity application for managing academic tasks, courses, exams, deadlines, and study time.

The application is hosted by **ASP.NET Core 10 MVC + Web API**. Razor pages provide the primary MVC workflow, while the original same-origin JavaScript application is retained at `/legacy` for continuity and comparison.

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

## Run locally

Requirements: .NET SDK 10.0 or later.

From `app/`:

```powershell
dotnet restore TaskMate.slnx
dotnet run --project src/TaskMate.Web/TaskMate.Web.csproj
```

The default launch profile listens at `http://localhost:5117`. The application applies EF Core migrations on startup and creates its SQLite database under `src/TaskMate.Web/App_Data/`.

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

- `app/src/TaskMate.Web/` — ASP.NET Core MVC host, API controllers, Razor compatibility routes, and the original frontend entry point.
- `app/src/TaskMate.Core/` — domain entities and enums.
- `app/src/TaskMate.Application/` — application DTOs, service contracts, and task/authentication use cases.
- `app/src/TaskMate.Infrastructure/` — EF Core context and migrations, repositories, and infrastructure services.
- `app/Frontend/` — original TaskMate HTML, CSS, JavaScript, and fonts served at `/`.
- `app/tests/TaskMate.Api.Tests/` — xUnit unit and API integration tests.
- `app/tests/TaskMate.Browser.Tests/` — Playwright end-to-end tests.
- `app/database/schema.sql` — SQL for a fresh SQLite database at the latest migration.
- `docs/` — project scope, specification, audit, and roadmap.

## Current limitations

Task subtasks/recurrence/attachments, richer dashboard analytics, profile/settings pages, automated backup/restore, and a production deployment smoke test are not implemented. In-app task/exam reminders and the notification inbox are implemented. SQLite is intended for local use or a single application instance. No production deployment has been verified.

## License

No license has been selected for this repository yet.
