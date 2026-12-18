# Quality, Testing & Diagnosis Evidence

## Automated test coverage
The xUnit suite in `app/tests/TaskMate.Api.Tests/` includes positive and negative authentication/API cases, owner isolation (including direct cross-user course reads), validation, password hashing, study sessions, exams, study goals/plans, notifications, and reminder business rules.

### Business-rule tests
- `Tasks_CanLinkToOwnedCourse_RejectForeignCourse_AndClearLinkOnCourseDelete`: deleting a course unlinks tasks without deleting them.
- `StudyGoals_TrackWeeklyOwnerSessionProgressAndValidateCourseOwnership`: progress counts the owner's completed study sessions and does not count planned blocks.
- `ReminderProcessor_IsIdempotentSkipsCompletedTasksAndKeepsInboxOwnerScoped`: reminder processing is idempotent, skips completed tasks, and scopes inbox records to their owner.
- `Courses_AreOwnedByTheCreatingUser`: the course owner can read their course while a second authenticated user receives `404 Not Found` when directly requesting that course ID. This is automated integration coverage, not a separate manual DevTools capture.

## Browser, responsive, and regression checks
Playwright tests in `app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js` cover J1/J2/J3, supporting views, no browser page errors, narrow (375px) and wide (1280px) layout overflow checks, keyboard skip navigation, and form labels. The suite is configured to run on Chromium, Firefox, and WebKit. CI run [50383734015](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50383734015) completed successfully on exact candidate commit `3c75fd9d2a7b1ccc9a88b37aa4dc367a12aa52c7`, including the Playwright step and artifact upload, so the configured three-project suite passed on that revision. GitHub Actions performs a fresh hosted checkout; this does not replace the team's separate local fresh-checkout rehearsal.

**Latest fully successful CI evidence:** [run 50383734015](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50383734015) passed on exact candidate commit `3c75fd9d2a7b1ccc9a88b37aa4dc367a12aa52c7`, including Release build, .NET suite, Playwright E2E, and artifact upload. The run uploaded [taskmate-browser-evidence](https://api.github.com/repos/mahmoudelsalmy/Student-Task-Manager/actions/artifacts/17265720824/zip), artifact ID `17265720824` (30-day retention).

Automated viewport overflow checks are not a full accessibility audit. Perform and record manual keyboard/focus review and assistive-technology checks where available.

## Insufficient-evidence diagnosis (M4)

The detailed [M4 diagnostic worksheet](m4-insufficient-evidence-diagnostic.md) is prepared with the evidence checklist and decision table. It is explicitly marked **not executed** until a team member records live task, preference, reminder-row, UTC-clock, worker-log, and inbox observations.

**Symptom:** A student reports no notification, while `GET /api/notifications` returns `200 OK` with an empty list.

**Why evidence is insufficient:** The HTTP status only confirms that the endpoint responded. It does not prove that a reminder was scheduled, due, processed, or suppressed.

**Further evidence required:** inspect the task due date/status, notification preferences, reminder scheduled time/status/idempotency key, current UTC time, and background worker logs. Compare the scheduled UTC instant with the current UTC instant. Do not claim a root cause until these observations distinguish the plausible causes.

## Open defects and next actions
- Manual fresh-checkout setup rehearsal and local restart proof remain outstanding.
- Real UI screenshots and redacted HTTP/database/security artifacts remain outstanding.
- Manual keyboard/focus/accessibility review remains outstanding.
- Team roster, individual contributions, and written approval reference must be attached.
- No final release tag should be created until these items are completed and the exact tagged revision passes CI.
