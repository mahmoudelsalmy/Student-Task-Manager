# TaskMate — Student Task Manager

TaskMate is a full-stack task manager for students. Register an account, organize assignments, exams, projects, and personal tasks, and keep an eye on what is due soon or overdue.

It uses an ASP.NET Core 10 MVC + Web API, EF Core 10, SQLite, JWT bearer authentication, and a responsive HTML/CSS/JavaScript frontend served by the API. No separate frontend server, Node.js, or npm install is needed.

## Features

- Email and password registration and login. Passwords are salted PBKDF2-HMAC-SHA256 hashes.
- JWT-protected, user-scoped task and course endpoints.
- Course management with course name, code, instructor, semester, and display color.
- Create, view, edit, complete, and delete tasks with due dates, priority, status, category, notes, and an optional course link.
- Monthly deadline calendar, status-based Kanban board, and a seven-day study planner with day-by-day suggested minutes based on non-completed task categories.
- Authenticated study-session creation, recent-session history, and total/weekly/monthly time summaries, with a recoverable Pomodoro focus timer and weekly goals in the MVC UI.
- Weekly study goals with optional course scope and progress calculated from completed sessions.
- A saved seven-day study planner with editable study blocks linked to optional courses and tasks.
- User-owned exam scheduling with course, local-time entry, duration, location and notes; assignments continue to use task categories.
- In-app notification inbox with read/unread state and per-user task/exam reminder preferences; a restart-safe background worker generates idempotent reminders.
- Dashboard totals for all tasks, completed tasks, deadlines due within seven days, overdue tasks, and completion percentage.
- Server-side title search, status/category/priority filters, upcoming date filters, and pagination.
- Responsive dashboard with mobile navigation and `/` as a keyboard shortcut to search.
- EF Core migrations applied at startup, migration sources, and a generated SQL setup script.
- Per-IP registration/login rate limiting, security headers, production JWT secret checks, and optional trusted proxy support.
- Docker image and Compose setup with persistent SQLite storage.

## Requirements

- .NET SDK 10.0 or later.
- Docker Engine with Docker Compose v2 for container deployment.

The frontend uses browser APIs and has no JavaScript package dependencies.

## Run locally

From the repository root:

```powershell
dotnet restore app/src/TaskMate.Web/TaskMate.Web.csproj
dotnet run --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

Or run `app/scripts/run.ps1` on Windows or `sh app/scripts/run.sh` on macOS/Linux. The launch profile listens at **http://localhost:5117**. Open the address, create an account, and add your first task. The database is created at `app/src/TaskMate.Web/App_Data/taskmate.db` on first startup.

The development JWT signing key in `appsettings.json` is for local use only. Production startup refuses to use it. Set a unique key of at least 32 bytes before starting in Production:

```powershell
$env:Authentication__Jwt__SigningKey = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$env:ASPNETCORE_ENVIRONMENT = "Production"
$env:ASPNETCORE_URLS = "http://localhost:8080"
dotnet run --no-launch-profile --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

For bash:

```bash
export Authentication__Jwt__SigningKey="$(openssl rand -base64 48)"
export ASPNETCORE_ENVIRONMENT=Production
export ASPNETCORE_URLS=http://localhost:8080
dotnet run --no-launch-profile --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

Set `ConnectionStrings__DefaultConnection` to change the SQLite location. Relative paths resolve from the API content directory. Keep the database on durable storage and back it up before upgrades. SQLite here is intended for local use or a single app instance. Use a server database and its EF provider for horizontally scaled deployments.

## Run tests

From the `app` directory:

```powershell
dotnet test TaskMate.slnx --configuration Release
```

The xUnit suite covers password hashing and verification, malformed password hashes, task text normalization, timestamps, authentication, task and course ownership, course validation, optional task-course links including deletion behavior, study-session API behavior, exams, study goals, notifications, and saved study-plan ownership and reference validation. Playwright covers the original frontend at `/`, account registration, task/course/exam workflows, the compatibility MVC routes, and API health. Run it from `app/tests/TaskMate.Browser.Tests/` with `npm install`, `npx playwright install chromium`, and `npm test`. GitHub Actions runs restore, build, JavaScript syntax checks, the .NET suite, and the Chromium browser suite for changes under `app/`.

## Database migrations

The app runs EF Core `Database.Migrate()` on startup. Versioned migrations are in `app/src/TaskMate.Infrastructure/Data/Migrations/`; `app/database/schema.sql` describes a fresh database at the latest migration. Back up the database file before upgrading an existing deployment. The automatic startup migrator does not create a backup for you. To manage migrations manually, install EF CLI and run from the repository root:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.13
dotnet ef database update --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

`app/database/schema.sql` initializes a fresh SQLite database at the latest migration, for example:

```powershell
sqlite3 app/src/TaskMate.Web/App_Data/taskmate.db ".read app/database/schema.sql"
```

SQLite does not support EF Core's idempotent migration scripts. Use the app's migrator or `dotnet ef database update` for an existing database.

## API overview

All JSON properties use camel case. Task statuses are `ToDo`, `InProgress`, and `Completed`; priorities are `Low`, `Medium`, and `High`; categories are `Assignment`, `Exam`, `Project`, and `Personal`. Dates use `yyyy-MM-dd` and represent calendar dates, not timestamps.

| Method | Route | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | No | Liveness response |
| `POST` | `/api/auth/register` | No | Create an account and return a bearer token |
| `POST` | `/api/auth/login` | No | Sign in and return a bearer token |
| `GET` | `/api/auth/me` | Yes | Return the signed-in profile |
| `GET` | `/api/dashboard?today=2026-10-22` | Yes | Summary counts using the supplied local date |
| `GET` | `/api/study/sessions?limit=50` | Yes | List up to 100 most recent owned study sessions |
| `POST` | `/api/study/sessions` | Yes | Record a completed study session with UTC start/end timestamps, actual focused seconds, and optional owned course/task IDs |
| `GET` | `/api/study/summary` | Yes | Return all-time, week and month study-minute totals |
| `GET` | `/api/study/goals` | Yes | List weekly goals with this-week session progress |
| `POST` | `/api/study/goals` | Yes | Create a weekly goal, optionally scoped to an owned course |
| `PUT` | `/api/study/goals/{id}` | Yes | Update an owned weekly goal |
| `DELETE` | `/api/study/goals/{id}` | Yes | Delete an owned weekly goal |
| `GET` | `/api/study/plan?fromUtc=...&throughUtc=...` | Yes | List owned study blocks in a UTC range of up to eight days |
| `POST` | `/api/study/plan` | Yes | Create a study block, optionally linked to an owned course and task |
| `PUT` | `/api/study/plan/{id}` | Yes | Update an owned study block |
| `DELETE` | `/api/study/plan/{id}` | Yes | Delete an owned study block |
| `GET` | `/api/notifications?limit=50&unreadOnly=false` | Yes | List the signed-in user's notifications and unread count |
| `GET` | `/api/notifications/preferences` | Yes | Read task and exam reminder preferences (enabled by default) |
| `PUT` | `/api/notifications/preferences` | Yes | Update task and exam reminder preferences |
| `POST` | `/api/notifications/{id}/read` | Yes | Mark one owned notification as read |
| `POST` | `/api/notifications/read-all` | Yes | Mark all owned notifications as read |
| `GET` | `/api/exams` | Yes | List the signed-in user's exams ordered by date |
| `POST` | `/api/exams` | Yes | Schedule an exam and optionally link an owned course; timestamps use UTC |
| `GET` | `/api/exams/{id}` | Yes | Read an owned exam |
| `PUT` | `/api/exams/{id}` | Yes | Update an owned exam |
| `DELETE` | `/api/exams/{id}` | Yes | Delete an owned exam |
| `GET` | `/api/courses` | Yes | List the signed-in user's courses |
| `POST` | `/api/courses` | Yes | Create a course |
| `GET` | `/api/courses/{id}` | Yes | Read one owned course |
| `PUT` | `/api/courses/{id}` | Yes | Update an owned course |
| `DELETE` | `/api/courses/{id}` | Yes | Delete an owned course |
| `GET` | `/api/tasks` | Yes | List tasks with filters and pagination |
| `GET` | `/api/tasks/{id}` | Yes | Read one owned task |
| `POST` | `/api/tasks` | Yes | Create a task |
| `PUT` | `/api/tasks/{id}` | Yes | Update an owned task |
| `DELETE` | `/api/tasks/{id}` | Yes | Delete an owned task |

`GET /api/tasks` accepts `status`, `category`, `priority`, `search`, `dueFrom`, `dueThrough`, `excludeCompleted`, `page`, and `pageSize`. Page size is limited to 100. A response has this shape:

Task create and update bodies accept an optional nullable `courseId`. The API only accepts a course owned by the signed-in user; omitting or sending `null` leaves a task unassigned. Deleting a course unlinks its tasks and preserves them.

A study-session request contains `startedAtUtc`, `endedAtUtc`, optional `courseId`, optional `taskId`, and optional `notes`. Sessions must be between 1 and 240 minutes, cannot be in the future, and referenced courses/tasks must belong to the signed-in user. Store and send timestamps as UTC instants.

Task reminders are scheduled 24 hours before the task due date (date-only task deadlines are treated as end-of-day UTC). Exams receive reminders 24 hours and one hour before the scheduled time. Reminder records are persisted with unique idempotency keys, revalidated against the current task/exam before delivery, and converted into in-app notifications by a hosted worker that retries after process restarts. No email or push notification is sent. Disable either reminder category in the Notifications page.

Study-plan blocks are scheduled intentions, not completed sessions. Creating or editing a block never increases study-time summaries; only a validated completed focus session does.

```json
{ "items": [], "page": 1, "pageSize": 20, "totalCount": 0, "totalPages": 0 }
```

Example registration:

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Alex Morgan",
  "email": "alex@example.edu",
  "password": "A-long-private-passphrase"
}
```

Example task create/update body:

```json
{
  "title": "Biology lab report",
  "description": "Finish the results and discussion sections.",
  "dueDate": "2026-10-28",
  "priority": "High",
  "status": "InProgress",
  "category": "Assignment"
}
```

Send the returned token in `Authorization: Bearer <token>` for protected routes. Validation errors use ASP.NET Core Problem Details responses. A task ID that is missing or belongs to another user returns `404`.


## MVC authentication

The Razor pages use a separate ASP.NET Core authentication cookie. The cookie is `HttpOnly` and `SameSite=Lax`, and the app requires the `Secure` flag outside Development and Testing. Cookie lifetime matches the JWT access-token lifetime.

- `GET /Account/Login` and `GET /Account/Register` render the MVC forms.
- `POST /Account/Login` and `POST /Account/Register` validate antiforgery tokens, apply the auth rate limit, and issue the MVC cookie plus a JWT for API calls.
- `GET /Account/AccessToken` returns the JWT to a browser that has a valid MVC cookie but no tab-scoped token. It requires the MVC cookie.
- `POST /Account/Logout` validates antiforgery and clears the MVC cookie.

MVC task, course, exam, calendar, planner, and focus pages require the cookie on the server. API controllers continue to require `Authorization: Bearer <token>`; the MVC cookie is not accepted as an API credential. The browser keeps the JWT in `sessionStorage` for same-origin API calls in the current tab, while the protected cookie authorizes MVC page requests.


## MVC feature pages

The MVC interface is the primary migration target and uses the existing same-origin API:

- `/` — dashboard task totals and navigation.
- `/Tasks` — task create/edit/delete, status changes, search, status/category/priority/date filters and pagination. Tasks may be linked to a course.
- `/Courses` and `/Exams` — create, edit and delete user-owned courses and scheduled exams.
- `/Planning/Calendar` — monthly task-deadline and exam calendar with links back to edit records.
- `/Planning/Board` — Kanban columns for To do, In progress and Completed, with persisted status updates.
- `/Planning/Planner` — seven-day view of task deadlines and persisted study blocks, including create/edit/delete and optional course/task links.
- `/StudyPage` — recoverable Pomodoro focus timer, completed-session history, weekly/monthly totals and editable weekly study goals.

The original interface remains available at `/legacy` as a compatibility path while the MVC application is the primary workflow. Keep it until a separate parity decision confirms it can be retired.

## Configuration

| Setting | Default | Notes |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | `Data Source=App_Data/taskmate.db;...` | SQLite connection string |
| `Authentication__Jwt__SigningKey` | Local development key | Production requires a unique secret of at least 32 bytes |
| `Authentication__Jwt__Issuer` | `TaskMate` | Token issuer |
| `Authentication__Jwt__Audience` | `TaskMate.Web` | Token audience |
| `Authentication__Jwt__AccessTokenMinutes` | `720` | Must be between 5 and 1440 minutes |
| `ForwardedHeaders__KnownProxies__0` | Unset | Optional trusted proxy IP for client IP and HTTPS scheme |
| `AllowedHosts` | `*` | Set this to your production host names |

The frontend keeps the bearer token in `sessionStorage` for the current browser tab. Tokens expire; users sign in again after expiry. Use HTTPS in production. Behind a reverse proxy, add its IP under `ForwardedHeaders:KnownProxies` and have it set `X-Forwarded-For` and `X-Forwarded-Proto`. Do not trust forwarded headers from untrusted clients.

## Docker deployment

Set a production signing secret and public host name, then start the app:

```powershell
Set-Location app
$env:TASKMATE_JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$env:TASKMATE_ALLOWED_HOSTS = "tasks.example.com"
docker compose up --build -d
```

The app listens on port 8080 inside the container. Compose publishes host port 8080 by default; set `TASKMATE_PORT` to change it. SQLite is stored in the persistent `taskmate-data` volume. Put the service behind a TLS-terminating reverse proxy, set `TASKMATE_ALLOWED_HOSTS`, configure the proxy IP if needed, and back up the volume.

## Project structure

```text
Student-Task-Manager/
├── app/
│   ├── src/
│   │   ├── TaskMate.Core/           # Domain entities and enums
│   │   ├── TaskMate.Application/    # DTOs, service contracts, and use cases
│   │   ├── TaskMate.Infrastructure/# EF Core, repositories, and integrations
│   │   └── TaskMate.Web/            # MVC/API host and compatibility views
│   ├── Frontend/             # Original HTML, CSS, JavaScript, and fonts
│   ├── database/schema.sql   # SQL for the latest migration
│   ├── scripts/              # Local run helpers
│   ├── tests/                # .NET and Playwright tests
│   ├── Dockerfile
│   ├── compose.yaml
│   └── TaskMate.slnx
├── docs/                     # Project documentation
├── .github/                  # CI workflows
└── README.md
```

## License

No license has been selected for this repository yet. Add one before redistributing the project.


## Course submission clarification (Fall 2026)

The root README and docs/REQUIREMENTS_TRACEABILITY.md are the current course-facing source of truth for the CSE362c / CSE5531 submission. The primary application UI is the original same-origin frontend at /; /legacy redirects to /. MVC authentication and protected compatibility routes are not a separate primary dashboard. Older paragraphs in this file that describe MVC pages as the primary workflow or the original interface as a retained legacy app are historical and should not be used to explain the current routing.

For the complete J1–J3 browser → HTTP → server validation/logic → SQLite → response → UI journeys, milestone readiness, diagnosis case and evidence structure, see:
- ../README.md
- ../docs/REQUIREMENTS_TRACEABILITY.md
- ../docs/DIAGNOSIS_CASE.md
- ../evidence/README.md

Do not claim visual, accessibility, cross-browser, or production deployment verification unless the corresponding reproducible evidence has actually been captured. The course does not require production hosting.
