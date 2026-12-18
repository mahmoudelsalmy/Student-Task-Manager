# Quality, Testing & Diagnosis Evidence

## Automated test coverage
The xUnit suite in `app/tests/TaskMate.Api.Tests/` includes positive and negative authentication/API cases, owner isolation, validation, password hashing, study sessions, exams, study goals/plans, notifications, and reminder business rules.

### Business-rule tests
- `Tasks_CanLinkToOwnedCourse_RejectForeignCourse_AndClearLinkOnCourseDelete`: deleting a course unlinks tasks without deleting them.
- `StudyGoals_TrackWeeklyOwnerSessionProgressAndValidateCourseOwnership`: progress counts the owner's completed study sessions and does not count planned blocks.
- `ReminderProcessor_IsIdempotentSkipsCompletedTasksAndKeepsInboxOwnerScoped`: reminder processing is idempotent, skips completed tasks, and scopes inbox records to their owner.

## Browser, responsive, and regression checks
Playwright tests in `app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js` cover J1/J2/J3, supporting views, no browser page errors, and narrow (375px) and wide (1280px) layout overflow checks. GitHub Actions runs restore, Release build, JS syntax checks, .NET tests, and Chromium E2E tests.

**Latest cleanup CI run:** [50336082317](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50336082317) passed for commit `6ef49708274ec0b948a8b0c1114885d22903d1da` (build, JS syntax checks, .NET suite, and Playwright E2E).

Automated viewport overflow checks are not a full accessibility audit. Perform and record manual keyboard/focus review and assistive-technology checks where available.

## Insufficient-evidence diagnosis (M4)
**Symptom:** A student reports no notification, while `GET /api/notifications` returns `200 OK` with an empty list.

**Why evidence is insufficient:** The HTTP status only confirms that the endpoint responded. It does not prove that a reminder was scheduled, due, processed, or suppressed.

**Further evidence required:** inspect the task due date/status, notification preferences, reminder scheduled time/status/idempotency key, current UTC time, and background worker logs. Compare the scheduled UTC instant with the current UTC instant. Do not claim a root cause until these observations distinguish the plausible causes.

## Open defects and next actions
- Manual fresh-checkout setup rehearsal and local restart proof remain outstanding.
- Real UI screenshots and redacted HTTP/database/security artifacts remain outstanding.
- Manual keyboard/focus/accessibility review remains outstanding.
- Team roster, individual contributions, and written approval reference must be attached.
- No final release tag should be created until these items are completed and the exact tagged revision passes CI.
