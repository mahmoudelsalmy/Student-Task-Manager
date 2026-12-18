# TaskMate — Course Project Report

**Course:** CSE362c / CSE5531 — Fall 2026  
**Project:** TaskMate — Student Academic ServiceHub  
**Domain:** Education / academic productivity (instructor approval record must be attached by the team)  
**Repository:** https://github.com/mahmoudelsalmy/Student-Task-Manager

> Submission status: this report is a source-grounded draft. Do not submit it as final until the team inserts the approved domain record, actual roster/contributions, captured manual evidence, and the final tested commit/tag.

## 1. Problem and scope

TaskMate supports university students organizing academic tasks, courses, exams, study plans, focus sessions, and reminders. The course-critical scope is demonstrated through three journeys:

- **J1 Browse/discover:** authenticated task search, filters, pagination, and owner-scoped results.
- **J2 Create/submit:** a labeled task form submits to the API; server validation and course ownership checks precede persistence.
- **J3 Review/update:** a user reads, edits, changes status, or deletes an owned task; another user cannot access that task.

The original same-origin HTML/CSS/JavaScript frontend is the primary interface at `/`. The ASP.NET Core host serves the frontend and JSON API. MVC routes remain for authentication/compatibility; `/legacy` redirects to the primary frontend.

## 2. Architecture

The solution is separated into four projects/layers:

- **Core:** domain entities and enumerations.
- **Application:** DTOs, service contracts, and application-level operations.
- **Infrastructure:** EF Core, SQLite persistence, migrations, and service implementations.
- **Web:** ASP.NET Core host, API controllers, authentication, and frontend hosting.

The browser uses JavaScript event handlers and explicit application state to call same-origin API endpoints and update rendered views. API controllers delegate to application interfaces rather than directly managing EF Core persistence.

## 3. API contract and validation

The primary task resource uses:

| Method | Route | Purpose | Expected success |
|---|---|---|---|
| GET | `/api/tasks` | Search/filter/paginate owned tasks | 200 |
| GET | `/api/tasks/{taskId}` | Read one owned task | 200 |
| POST | `/api/tasks` | Create a task | 201 |
| PUT | `/api/tasks/{taskId}` | Update an owned task | 200 |
| DELETE | `/api/tasks/{taskId}` | Delete an owned task | 204 |

The task-list endpoint rejects invalid page/page-size values, overlong search strings, undefined enum filters, and reversed due-date ranges. Create/update also verify that a selected course belongs to the authenticated user. API controllers require authentication and obtain the owner identifier from the validated JWT subject claim. Missing or non-owned records return 404 rather than disclosing another user's resource.

## 4. Data and persistence

EF Core migrations create the SQLite schema. The application applies migrations at startup. The automated persistence regression test uses an on-disk SQLite database, creates a task through one host instance, disposes that host, starts a fresh host against the same database file, and verifies that the task remains available.

For the final submission, attach the actual schema/migration output and a redacted before/after database inspection for J2/J3. Do not attach a live database containing personal data.

## 5. Quality verification

Automated verification is configured in `.github/workflows/taskmate-ci.yml` and includes Release build, JavaScript syntax checks, .NET tests, and Playwright Chromium browser tests. The browser suite covers registration and task CRUD, compatibility routing, SPA sign-in, notification preferences, narrow viewport behavior, and keyboard navigation/accessibility naming.

**Latest CI record:** update this section only after checking the workflow run for the final candidate commit. Record the exact commit SHA, run URL, build result, .NET test count/result, and Playwright pass/fail count. Do not copy results from an earlier commit.

## 6. Security controls

Implemented controls visible in the source include:

- JWT issuer, audience, signature, and lifetime validation.
- Password hashing through the application password-hashing service.
- Authentication rate limiting for registration and login.
- Per-user resource scoping and ownership checks in service operations.
- SameSite/HttpOnly cookie settings for MVC compatibility authentication.
- Antiforgery validation on MVC cookie-authenticated state-changing paths.
- Response security headers including content-type sniffing protection, frame denial, referrer policy, permissions policy, and a Content Security Policy.
- Production startup checks for a non-development JWT signing key and explicit AllowedHosts.

Attach the actual security regression output and a manual configuration review before claiming every control has been verified in deployment. No production deployment is claimed.

## 7. Diagnosis and defect evidence

A diagnosis exercise is documented in `docs/DIAGNOSIS_CASE.md`. It explains why a missing task in the UI cannot be diagnosed from a success toast alone and identifies the browser network/console, server logs, API read, and stored database row as necessary evidence.

The keyboard skip-link regression was also detected by a Playwright test: the authentication view needed the skip link to target `#auth-main`, while the authenticated workspace needs `#main-content`. The test initially failed because the link remained pointed at the workspace target on the authentication screen. The frontend now updates the target when switching views. Attach the failing and passing CI run evidence before describing this defect as verified fixed.

## 8. Limitations and open items

- Official instructor approval of the service domain and the actual team roster/contributions must be supplied by the students.
- Manual wide/narrow screenshots, redacted HTTP traces, database before/after evidence, and a clean-checkout setup rehearsal must be captured.
- Cross-browser checks beyond Chromium and a complete manual accessibility review remain to be recorded.
- The final CI result for the release candidate must be confirmed.
- The final annotated version tag, report review, presentation, demo, and individual-defense preparation must be completed against the same commit.

## 9. Individual contributions

Complete this table truthfully from the team's actual work; do not infer names or contributions.

| Team member | Student ID | Implemented work | Evidence / commit references |
|---|---|---|---|
| [Add actual member] | [Add ID] | [Describe own work] | [Commits / evidence] |

## 10. Reproducible setup

Prerequisites: .NET SDK 10.0 or later. Node.js 20+ and npm are required only for browser tests.

From repository root:

```powershell
dotnet restore app/TaskMate.slnx
dotnet run --project app/src/TaskMate.Web/TaskMate.Web.csproj
```

Open the URL printed by ASP.NET Core (default local profile: `http://localhost:5117`).

Run .NET tests:

```powershell
dotnet test app/TaskMate.slnx --configuration Release
```

Run browser tests:

```powershell
Set-Location app/tests/TaskMate.Browser.Tests
npm ci
npx playwright install chromium
npm test
```

## 11. Final submission checklist

- [ ] Attach instructor domain approval and complete the actual team roster.
- [ ] Capture UI, HTTP, validation, database, quality, and security evidence.
- [ ] Rehearse setup and J1–J3 from a clean checkout.
- [ ] Confirm the exact final CI run and commit SHA.
- [ ] Complete contribution statements and individual-defense preparation.
- [ ] Prepare the presentation and demo script.
- [ ] Create the final annotated tag only after the candidate is verified.
