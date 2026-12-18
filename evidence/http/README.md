# HTTP & API Contract Evidence (`evidence/http/`)

All API endpoints are served under `/api/*` by ASP.NET Core controllers in `app/backend/TaskMate.Web/Controllers/API/` using `camelCase` JSON serialization and RFC 7807 `ProblemDetails` for controlled errors.

## 1. Core User Journeys (J1, J2, J3)

### J1 — Browse or Discover (`GET /api/tasks`)
- **Controller:** `TasksController.GetTasks` (`app/backend/TaskMate.Web/Controllers/API/TasksController.cs`)
- **Method & Route:** `GET /api/tasks?status=&category=&priority=&search=&dueFrom=&dueThrough=&excludeCompleted=false&page=1&pageSize=20`
- **Auth:** Required (`[Authorize]` — JWT Bearer); returns `401 Unauthorized` if unauthenticated.
- **Success:** `200 OK` with `{ "items": [...], "page": 1, "pageSize": 20, "totalCount": N, "totalPages": M }`, strictly filtered to `UserId`.
- **Invalid Query:** `400 Bad Request` (`ProblemDetails`) if `page < 1`, `pageSize` not in `1..100`, `search.Length > 120`, invalid enum, or `dueFrom > dueThrough`.

### J2 — Create or Submit (`POST /api/tasks`)
- **Controller:** `TasksController.CreateTask`
- **Method & Route:** `POST /api/tasks`
- **Auth:** Required (`401 Unauthorized` if missing).
- **Validation:** Validates DTO fields and verifies `CourseId` (if provided) belongs to the signed-in user (`400 Bad Request` if foreign).
- **Success:** `201 Created` with `Location` header pointing to `GET /api/tasks/{taskId}` and the created `TaskResponse` JSON.

### J3 — Review or Update (`GET / PUT / DELETE /api/tasks/{taskId}`)
- **Controller:** `TasksController.GetTask`, `UpdateTask`, `DeleteTask`
- **Success:** `200 OK` (`GET`/`PUT`), `204 No Content` (`DELETE`).
- **Ownership / Missing:** `404 Not Found` when the task does not exist or belongs to another user (prevents cross-user existence disclosure).

## 2. Supporting Endpoints
| Area | Routes | Status Codes Verified |
|---|---|---|
| Health | `GET /api/health` | `200 OK` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | `200`, `400`, `401`, `409`, `429` |
| Courses | `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/{id}` | `200`, `201`, `204`, `400`, `401`, `404` |
| Exams | `GET/POST /api/exams`, `GET/PUT/DELETE /api/exams/{id}` | `200`, `201`, `204`, `400`, `401`, `404` |
| Study | `GET/POST /api/study/sessions`, `GET /api/study/summary`, `/api/study/goals`, `/api/study/plan` | `200`, `201`, `204`, `400`, `401`, `404` |
| Notifications | `GET /api/notifications`, `GET/PUT /api/notifications/preferences`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all` | `200`, `400`, `401`, `404` |

## 3. Automated HTTP Verification
All HTTP contracts above are exercised by `TaskMate.Api.Tests` (`ApiIntegrationTests.cs`, `NotificationApiTests.cs`, `MvcAuthRoutingTests.cs`, `MvcRoutingTests.cs`) using `WebApplicationFactory<Program>`.
