# TaskMate — Student Academic Task Manager

TaskMate is a ServiceHub web application in the **Education / Academic Productivity** domain. It helps university students manage academic tasks, courses, exams, study sessions, study plans, and reminders.

The application is hosted by **ASP.NET Core 10 Web API** and serves the **original Full Application SPA** directly at `/`. This is the only browser interface; there is no alternate MVC/Razor interface.

## Required user journeys

- **J1 — Browse/discover:** Sign in, search and filter tasks, and browse only the current user's records (`GET /api/tasks`).
- **J2 — Create/submit:** Submit the labeled task form; the API validates the request and course ownership, persists the record in SQLite, returns `201 Created`, and the SPA renders the saved task.
- **J3 — Review/update:** Read, edit, change status, or delete a task. The API enforces owner authorization and returns controlled status codes.

## Technology and security

- .NET 10 / ASP.NET Core Web API; EF Core 10; SQLite
- Original HTML/CSS/vanilla JavaScript SPA
- JWT bearer authentication; PBKDF2 password hashing
- Server-side validation, user-scoped queries, authentication rate limiting, CSP and security response headers
- xUnit API/unit tests, Playwright Chromium, Firefox, and WebKit browser tests, GitHub Actions CI

## Run locally

Prerequisite: .NET SDK 10.0 or later.

From the repository root:

```powershell
dotnet restore app/TaskMate.slnx
dotnet run --project app/backend/TaskMate.Web/TaskMate.Web.csproj
```

Open the URL printed by ASP.NET Core (the default launch profile uses `http://localhost:5117`). The application applies EF Core migrations at startup and stores the SQLite database under `app/backend/TaskMate.Web/App_Data/`.

## Test

```powershell
dotnet test app/TaskMate.slnx --configuration Release
```

Browser tests:

```powershell
cd app/tests/TaskMate.Browser.Tests
npm install
npx playwright install chromium firefox webkit
npm test
```

GitHub Actions runs restore, Release build, JavaScript syntax checks, the .NET test suite, and Chromium, Firefox, and WebKit end-to-end tests.

## Manual verification

Follow [`docs/MANUAL_TEST_RUNBOOK.md`](docs/MANUAL_TEST_RUNBOOK.md) and record each actual result using [`evidence/quality/manual-test-record-template.md`](evidence/quality/manual-test-record-template.md). Manual checks remain pending until executed on the final candidate revision.

## Repository map

- `app/Frontend/` — the only browser SPA, served at `/`.
- `app/backend/TaskMate.Web/` — API controllers, contracts, domain, services, repositories, and EF migrations.
- `app/tests/TaskMate.Api.Tests/` — xUnit unit and integration tests.
- `app/tests/TaskMate.Browser.Tests/` — Playwright E2E tests.
- `app/database/schema.sql`, `seed.sql` — fresh schema and synthetic sample data.
- `docs/` — scope, interaction/state plan, report, development checklist, manual test runbook, and demo script.
- `evidence/` — UI, HTTP, validation, quality, and security evidence folders.

## Submission status

The team reports that the instructor approved the Education / Academic Productivity domain (confirmed by the project owner on 2026-12-18). Attach a written approval message or verifiable reference if available. The complete team roster, individual contributions, fresh-checkout local rehearsal, manual accessibility review, and redacted evidence artifacts must be completed before the final tag. See [Development Plan](docs/DEVELOPMENT_PLAN.md) and [Project Report](docs/REPORT.md).

## Current limitations

SQLite is intended for local or single-instance use. Automated backup/restore, production deployment verification, task attachments/recurrence, and richer analytics are outside the current implementation scope.
