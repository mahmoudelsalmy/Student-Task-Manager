# CSE362c / CSE5531 — Requirements traceability and milestone evidence

Project: **TaskMate — student academic task and study support**  
Service domain: education / academic productivity.  
Primary interface: original same-origin HTML/CSS/vanilla-JavaScript frontend at /.  
Server: ASP.NET Core 10 Web API + MVC compatibility/authentication endpoints.  
Persistence: EF Core 10 + SQLite migrations.

> Team roster and official domain-approval record must be completed by the students. Do not invent names or claim approval without the instructor/team record.

## J1 — Browse / discover
- UI: task list, title search, status/category/priority/date filters, pagination.
- HTTP: authenticated GET /api/tasks.
- Server: validates query ranges and enum values; scopes results to authenticated user.
- Stored data: EF Core reads from SQLite.
- Response/UI: paged task DTOs drive the rendered task list and empty state.
- Evidence: filter UI, Network request/response, database rows for two test users proving owner isolation.

## J2 — Create / submit
- UI: labeled task form.
- HTTP: authenticated POST /api/tasks.
- Server: validates request and verifies selected course belongs to current user.
- Stored data: EF Core saves task to SQLite.
- Response/UI: 201 Created with resource location and created task; frontend refreshes.
- Evidence: valid request/201, invalid request/400 Problem Details, database row, restart-persistence output.

## J3 — Review / update
- UI: edit task, change status, delete task.
- HTTP: GET, PUT, DELETE /api/tasks/{id}.
- Server: authentication, owner-scoped lookup, validation and business logic.
- Stored data: changed task fields or deleted row.
- Response/UI: updated DTO / 204 response; list reflects new state.
- Evidence: before/after database values and negative cross-user read/update/delete results.

## Technical requirements matrix

| Requirement | Implementation / verification |
|---|---|
| Semantic HTML and labeled forms | Original frontend and MVC auth forms; verify keyboard and labels |
| Responsive wide/narrow layouts | CSS responsive rules; capture 1440x900 and 390x844 after manual visual check |
| JavaScript events/state/rendering | app/Frontend/app.js; trace task submit and filter interaction |
| API routes/status/error handling | API controllers; xUnit integration tests |
| Persistent CRUD | EF Core + SQLite migrations; restart regression test |
| Positive/negative/business-rule tests | xUnit unit/integration suites and Playwright E2E |
| Security | JWT validation, PBKDF2 password hashing, rate limiting, owner-scoped queries, security headers, antiforgery |
| Insufficient-evidence diagnosis | docs/DIAGNOSIS_CASE.md |
| Regression | .github/workflows/taskmate-ci.yml |

## Milestones

| Gate | Readiness | Evidence still required / action |
|---|---|---|
| M0 | Partial | Attach official approval and team roster |
| M1 | Partial | Capture wide/narrow screenshots; run keyboard/form-label check; preserve commit history |
| M2 | Partial | Record event → state → derived data → render trace; attach a real defect's before/after evidence |
| M3 | Implemented; verify reproducibly | Run J1–J3; capture HTTP/database evidence; restart test |
| M4 | Partial | Complete accessibility/browser compatibility checks; attach security-test output and diagnosis evidence |
| M5 | Not release-ready | Clean-checkout setup rehearsal, evidence bundle, report, presentation, demo script, defense notes and final tag |

## Evidence naming convention
Use evidence/<area>/<gate>-<scenario>-<date>.<ext>. Examples:
- evidence/UI/M1-task-list-desktop-YYYY-MM-DD.png
- evidence/HTTP/M3-create-task-request-response.txt
- evidence/Database/M3-task-row-after-restart.txt
- evidence/Quality/M4-test-run.txt
- evidence/Security/M4-owner-isolation-test.txt

Only add evidence after actually capturing or running it. Never replace missing evidence with a planned filename or illustrative screenshot.
