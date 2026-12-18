# TaskMate — Demonstration Script

**Target duration:** 6–8 minutes  
**Run against:** the exact commit recorded in the final report.  
**Before recording:** use synthetic accounts/data; clear stale browser data; confirm the app and database start cleanly.

## 1. Start and orient (30 seconds)

1. Show the repository commit SHA and the README setup instructions.
2. Start the application with:
   `dotnet run --project app/src/TaskMate.Web/TaskMate.Web.csproj`
3. Open the local URL printed by ASP.NET Core.
4. Explain that the original TaskMate frontend at `/` is the primary UI.

## 2. J1 — Browse / discover (1–1.5 minutes)

1. Sign in with a synthetic test account.
2. Open the task list and show search, status/category/priority filters, and pagination.
3. Enter a search term or select a filter.
4. In browser Developer Tools → Network, show the authenticated `GET /api/tasks` request and response.
5. Explain that the server validates query parameters and scopes the query to the current user.

**Evidence to save:** redacted request/response, visible filtered UI, and a database query/row set demonstrating the test user's records.

## 3. J2 — Create / submit (1–1.5 minutes)

1. Open the task form and point out its labeled fields.
2. Submit a valid synthetic task.
3. Show the `POST /api/tasks` request and `201 Created` response.
4. Show the task in the refreshed list.
5. Demonstrate a server-side invalid request using an API client (not only browser required-field validation); show the 400 Problem Details response.
6. Inspect the persisted SQLite row using a safe read-only query.

**Evidence to save:** valid and invalid request/response bodies with tokens redacted, plus the created database row.

## 4. J3 — Review / update (1–1.5 minutes)

1. Edit the created task and save the change.
2. Change its status and show the updated UI.
3. Demonstrate an owner-isolation negative test using a second synthetic account: attempt to read/update the first user's task and show the 404 response.
4. Delete the task as its owner and show the 204 response and its removal from the list.

**Evidence to save:** redacted PUT/DELETE responses, before/after stored values, and the second user's 404 result.

## 5. Persistence and quality (1 minute)

1. Show the SQLite restart-persistence regression test and its result.
2. Show the CI run for the exact candidate commit, including .NET and Playwright results.
3. Show the narrow viewport and keyboard skip-link test.
4. Briefly point to the security regression suite and explain the controls it exercises.

## 6. Close (30 seconds)

Summarize the browser → HTTP → server validation/logic → SQLite → response → rendered UI flow. State limitations honestly and identify the tagged commit used for the submission.

## Presenter reminders

- Never display a real password, JWT, private student data, or production database.
- Do not claim a check passed unless the result is visible and belongs to the demonstrated commit.
- Every team member should be able to explain one complete cross-layer journey and their own code.
