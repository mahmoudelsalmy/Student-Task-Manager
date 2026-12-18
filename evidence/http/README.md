# HTTP & API Contract Evidence

The original Full Application SPA is served at `/`. API routes are under `/api/*`, use camelCase JSON, and return controlled error responses (including ProblemDetails where configured). Protected endpoints require a JWT bearer token.

## J1 — Browse/discover
- **Request:** `GET /api/tasks?search=...&status=...&category=...&priority=...&page=1&pageSize=20`
- **Success:** `200 OK`, paged result containing only the authenticated user's records.
- **Negative cases:** missing/invalid token → `401`; invalid page/filter bounds → `400`.

## J2 — Create/submit
- **Request:** `POST /api/tasks` with title, description, due date, priority, status, category, and optional course identifier.
- **Success:** `201 Created` and a Location header for the created resource.
- **Negative cases:** invalid fields or foreign course reference → `400`; unauthenticated → `401`.

## J3 — Review/update
- **Requests:** `GET/PUT/DELETE /api/tasks/{taskId}`.
- **Success:** `200 OK` for GET/PUT; `204 No Content` for DELETE.
- **Negative cases:** unauthenticated → `401`; missing or another user's task → `404`.

## Supporting endpoints
| Area | Routes |
|---|---|
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Courses | `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/{id}` |
| Exams | `GET/POST /api/exams`, `GET/PUT/DELETE /api/exams/{id}` |
| Study | `/api/study/*` |
| Notifications | `/api/notifications/*` |

## Automated verification
The xUnit integration suite uses `WebApplicationFactory<Program>`; the Playwright suite drives the actual SPA in Chromium. For submission, attach redacted request/response traces and the exact CI run for the final commit. Never expose bearer tokens, passwords, cookies, or personal data.
