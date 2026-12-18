# Manual Test Runbook — TaskMate

Use this runbook on the exact candidate revision intended for submission. These are instructions, not evidence that a test has passed. Record the actual outcome and attach genuine screenshots or redacted traces. Never mark PASS without running the steps.

## 1. Record the test environment

Create a copy of `evidence/quality/manual-test-record-template.md` for the test session and fill in:

- Date and local time
- Tester
- OS and browser/version
- Git branch and full commit SHA (`git rev-parse HEAD`)
- .NET SDK version (`dotnet --version`)
- App URL and database path (do not copy database contents into evidence)
- Result: PASS / FAIL / BLOCKED, plus issue link if applicable

## 2. Clean setup and automated baseline

From a fresh checkout, open PowerShell at the repository root:

```powershell
git status --short
git rev-parse HEAD
dotnet --info
dotnet restore app/TaskMate.slnx
dotnet build app/TaskMate.slnx --configuration Release
dotnet test app/TaskMate.slnx --configuration Release
```

Record the exit code and test summary. For browser tests:

```powershell
Set-Location app/tests/TaskMate.Browser.Tests
npm ci
npx playwright install chromium
npm test
```

The CI workflow may run additional browser engines. Do not claim Firefox/WebKit passed unless those jobs actually ran successfully.

## 3. Start the app and prepare two accounts

In a second PowerShell window, from the repository root:

```powershell
dotnet run --project app/backend/TaskMate.Web/TaskMate.Web.csproj
```

Open the printed local URL (normally `http://localhost:5117`). Register two synthetic test accounts, User A and User B, using test-only email addresses and passwords. Do not use real student data. Keep the two accounts separate; use a private/incognito browser window for User B.

## 4. J1 — Browse, search, and filter

1. Sign in as User A.
2. Create at least two tasks with different titles, statuses, priorities, categories, and due dates.
3. Use the task search field to find one task by a distinctive word.
4. Apply status, priority, and category filters; clear filters afterward.
5. Confirm pagination or page-size behavior if enough records exist.
6. Sign in as User B and confirm User A's tasks are not visible.

**Expected:** the interface shows only the signed-in user's records and the search/filter results match the selected criteria. Capture the task list and active filters.

## 5. J2 — Create and validate a record

1. As User A, submit a valid task through the labeled task form.
2. Confirm the new task appears in the interface.
3. Refresh the page and confirm it remains.
4. Submit an invalid task (for example, blank title or invalid date) using the UI if possible.
5. Confirm a clear validation message appears and no invalid task is created.
6. If courses are available, create a course and link a task to it; attempt a foreign/nonexistent course ID through the API test below.

**Expected:** valid submission is persisted; invalid submission is rejected by server validation and does not create a record. Capture the success and validation states.

## 6. J3 — Review and update

1. Open a saved task.
2. Change its title, priority, due date, or status and save.
3. Confirm the updated values render.
4. Mark a task completed and confirm the dashboard/list state updates.
5. Delete a disposable test task and confirm it disappears after refresh.

**Expected:** the UI reflects server-persisted updates, not just temporary client state.

## 7. Persistence across process restart

1. Create a uniquely named task, e.g. `RESTART-PROOF-<date-time>`.
2. Stop the app with Ctrl+C.
3. Start it again with the same command and database configuration.
4. Sign in as User A and search for the unique task.

**Expected:** the task remains after restart. Record the task title and app revision; do not attach the SQLite database if it contains personal data.

## 8. HTTP contract and server-side rejection

Use browser DevTools → Network, or a REST client. Sign in and copy the bearer token only into the local REST client. Never include it in screenshots or saved evidence.

Base URL example: `http://localhost:5117`.

- J1: `GET /api/tasks?page=1&pageSize=20` with `Authorization: Bearer <token>` → expect `200`.
- J2: `POST /api/tasks` with JSON body and `Content-Type: application/json` → expect `201` for valid data.
- Invalid J2: repeat POST with blank title or malformed field → expect `400`; confirm no row was created by requesting the list again.
- J3: `PUT /api/tasks/{id}` for User A's task → expect `200`; `DELETE /api/tasks/{id}` for a disposable task → expect `204`.
- Unauthenticated: call `GET /api/tasks` without Authorization → expect `401`.
- Cross-user: obtain a task ID owned by User B, then request it while authenticated as User A → expect `404` (do not expose either user's token).
- Missing resource: request a random/nonexistent task ID → expect `404`.

Save redacted request/response evidence. Remove Authorization headers, tokens, passwords, cookies, real email addresses, and personal data before committing evidence.

## 9. Security demonstrations

1. **Authentication:** call a protected endpoint without a token; record the actual status (expected `401`).
2. **Ownership/IDOR:** as User A, try to read/update/delete User B's task ID; expected `404` and no change to User B's data.
3. **Rate limiting:** in a controlled local test, send repeated invalid login attempts from the same client IP until the configured limit is reached; expect `429`. Stop after observing the limit. Do not run this against a shared/production service.
4. **Response headers:** inspect a normal app/API response in DevTools → Network → Headers. Verify `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
5. **Secret hygiene:** inspect `git status --short` and `git diff`; verify no passwords, SMTP app password, JWT signing key, tokens, or personal data are staged or committed.

Record actual results and redact all sensitive values.

## 10. Keyboard, focus, responsive, and browser checks

1. Reload the app and use Tab / Shift+Tab only; confirm focus is visible and moves in a logical order.
2. Activate navigation, buttons, dialogs, and form controls using Enter/Space where appropriate.
3. Confirm every form field has an understandable visible or programmatic label.
4. Open and close dialogs; confirm focus is usable and returns sensibly after closing.
5. Test at a narrow viewport around 375px and a desktop viewport around 1280px. Confirm no horizontal page overflow and that controls remain usable.
6. Repeat core J1/J2/J3 flows in the supported browsers available to the team (at minimum Chromium; also Firefox/WebKit if installed).
7. If a screen reader is available, inspect page landmarks, form labels, error messages, and button names.

Record browser versions, any issues, and screenshots from the actual tested build. Automated viewport checks do not replace this review.

## 11. Email and reminder checks (optional configuration)

Email is disabled by default. To test SMTP, configure .NET User Secrets in the backend project (never commit these values):

```powershell
Set-Location app/backend/TaskMate.Web
dotnet user-secrets set "Email:Enabled" "true"
dotnet user-secrets set "Email:Smtp:Host" "smtp.gmail.com"
dotnet user-secrets set "Email:Smtp:Port" "587"
dotnet user-secrets set "Email:Smtp:Username" "your-sender@gmail.com"
dotnet user-secrets set "Email:Smtp:Password" "your-provider-app-password"
dotnet user-secrets set "Email:From" "your-sender@gmail.com"
```

Restart the app, create a test task with a due date that causes its reminder to become due, and verify separately:
- The in-app notification appears in `GET /api/notifications` / Notifications page.
- The test mailbox receives the task reminder email.
- The application log reports successful email delivery.

Do not wait for or claim a result until the scheduled reminder time has actually passed. Date-only task reminder scheduling currently uses end-of-day UTC semantics; confirm the intended local delivery time before changing or judging that behavior. Disable email after the test with `dotnet user-secrets set "Email:Enabled" "false"`.

## 12. Insufficient-evidence diagnosis (required M4 case)

**Scenario:** Notifications API returns `200 OK` but the inbox is empty.

Do not conclude that the reminder system is broken or working based on the HTTP status alone. Gather:
- Task owner, due date, and status
- User reminder preferences
- Matching reminder row: kind, scheduled UTC time, status, idempotency key, processed time
- Current UTC time
- Background worker logs
- Whether a notification row exists for the reminder

Then explain which facts are still missing and whether the reminder is pending, not yet due, cancelled, sent, or absent. Redact user identifiers and email addresses in the evidence.

## 13. Evidence checklist

Save only genuine artifacts under the matching folders:

- `evidence/ui/`: J1/J2/J3 screenshots, validation feedback, responsive and keyboard observations.
- `evidence/http/`: redacted successful and rejected request/response traces.
- `evidence/validation/`: invalid input and persistence/restart results.
- `evidence/security/`: authentication, cross-user, rate-limit, and response-header results.
- `evidence/quality/`: environment record, test output, accessibility/browser review, and insufficient-evidence diagnosis.

For every test, record date, tester, machine/OS, browser, branch/SHA, exact steps, expected result, actual result, PASS/FAIL/BLOCKED, and artifact path. Do not create the final version tag until all submission blockers are honestly resolved.
