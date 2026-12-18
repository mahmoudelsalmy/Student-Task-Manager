# TaskMate — Student Academic ServiceHub

TaskMate is a small full-stack service application in the **education / academic productivity** domain. It helps university students discover, create, review, update, and organize academic tasks, courses, exams, study plans, focus sessions, and reminders.

The original same-origin TaskMate frontend is the primary user interface at /. ASP.NET Core hosts the frontend assets and JSON API. Razor MVC endpoints remain for authentication and compatibility; /legacy redirects to the same primary frontend. There is one application UI, not a second redesigned dashboard.

## Course journeys (J1–J3)

### J1 — Browse / discover
1. Sign in and open the task list.
2. Search by title and filter by status, category, priority, or due-date range.
3. The browser sends an authenticated GET /api/tasks request with query parameters.
4. The server validates filters, scopes results to the signed-in owner, and reads from SQLite.
5. The paginated response updates the visible task list and empty state.

### J2 — Create / submit
1. Open the labeled task form and enter a title and optional details.
2. The browser sends POST /api/tasks with the bearer token.
3. The server validates the request and verifies that any selected course belongs to the current user.
4. EF Core saves the task to SQLite.
5. The API returns 201 Created; the frontend refreshes and displays the saved task.

### J3 — Review / update
1. Open an existing task, edit its details, change its status, or delete it.
2. The browser sends GET, PUT, or DELETE /api/tasks/{id}.
3. The server authenticates the user, checks ownership, validates changes, and updates/deletes the stored record.
4. The response is reflected in the task list. A different user cannot read or update the task.

## Features
- Account registration and sign-in.
- User-scoped task CRUD, search, filters, pagination, status and priority.
- Course management and course-task relationships.
- Exam scheduling and monthly calendar.
- Kanban status board and seven-day study planner with saved blocks.
- Pomodoro focus sessions and weekly study goals.
- In-app notifications and persistent task/exam reminders.
- Responsive frontend, light/dark theme, keyboard-friendly controls.

## Technology
- .NET 10 / ASP.NET Core MVC + Web API
- Entity Framework Core 10 + SQLite
- JWT bearer authentication; separate MVC cookie for compatibility routes
- HTML, CSS, vanilla JavaScript
- xUnit and Playwright / Chromium

## Prerequisites
- .NET SDK 10.0 or later
- Node.js 20+ and npm (only for Playwright browser tests)
- Chromium installed through Playwright for browser tests

## Run locally
From the repository root:

```powershell
dotnet restore app/TaskMate.slnx
dotnet run --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

Open http://localhost:5117 (or the URL printed by ASP.NET Core). On first start, EF Core applies migrations and SQLite creates the database under app/src/TaskMate.Web/App_Data/.

The checked-in JWT key is for local development only. For Production, provide a unique signing key of at least 32 bytes and a specific AllowedHosts value using environment variables. Never commit real credentials or tokens.

## Tests
From the repository root:

```powershell
dotnet test app/TaskMate.slnx --configuration Release
```

Browser tests:

```powershell
Set-Location app/tests/TaskMate.Browser.Tests
npm ci
npx playwright install chromium
npm test
```

GitHub Actions workflow: .github/workflows/taskmate-ci.yml.

## Repository map
- app/Frontend/ — primary original HTML/CSS/JavaScript frontend.
- app/src/TaskMate.Web/ — ASP.NET Core host, API controllers, MVC compatibility/auth routes.
- app/src/TaskMate.Core/ — domain entities and enums.
- app/src/TaskMate.Application/ — DTOs, contracts and use cases.
- app/src/TaskMate.Infrastructure/ — EF Core context, SQLite migrations and repositories.
- app/tests/TaskMate.Api.Tests/ — unit and API integration tests.
- app/tests/TaskMate.Browser.Tests/ — Playwright end-to-end tests.
- docs/ — scope, specification, diagnosis and course traceability.
- evidence/ — reproducible course evidence, added only after checks are performed.

## Evidence and submission
See docs/REQUIREMENTS_TRACEABILITY.md, docs/DIAGNOSIS_CASE.md, docs/FINAL_REPORT.md, docs/DEMO_SCRIPT.md, docs/TEAM_AND_APPROVAL.md, and evidence/README.md.

The project must not be described as fully course-verified until the team has captured actual UI, HTTP, database, quality and security evidence, attached the official team roster/domain approval, rehearsed setup from a clean checkout, and prepared the report, presentation, demo script and final tag.

## Current limitations
SQLite is intended for local/single-instance use. Subtasks, recurring tasks, attachments, richer analytics, profile editing and automated backup/restore are not included in the current scope. No production hosting is required by the course and none is claimed.
