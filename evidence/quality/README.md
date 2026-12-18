# Quality, Testing & Diagnosis Evidence (`evidence/quality/`)

## 1. Automated Test Coverage
### Positive & Negative Tests (`app/tests/TaskMate.Api.Tests/`)
- **Positive:** `HealthEndpoint_ReturnsOk`, `AuthFlow_RegistersLogsInAndProtectsUserTasks`, `CreateTask_TrimsText_AndSetsOwnerAndTimestamps`, `StudySessions_AreValidatedOwnerScopedAndIncludedInSummaries`, `Exams_AreCrudOwnerScopedAndValidateCourseAndUtc`, `StudyPlanBlocks_AreCrudOwnerScopedAndValidateReferences`.
- **Negative:** `TaskEndpoints_RequireAuthentication`, `Register_RejectsInvalidRequest`, `Dashboard_RejectsDatesOutsideExpectedFormat`, `Courses_RejectInvalidColor`, `NotificationInbox_RejectsOutOfRangeLimit`, `Verify_RejectsIncorrectPassword`, `Verify_RejectsMalformedHash`, `Login_RejectsExternalReturnUrl`.

### Business-Rule Tests
- `Tasks_CanLinkToOwnedCourse_RejectForeignCourse_AndClearLinkOnCourseDelete`: Verifies that deleting a course unlinks its tasks (`CourseId = null`) without deleting the tasks.
- `StudyGoals_TrackWeeklyOwnerSessionProgressAndValidateCourseOwnership`: Verifies weekly goal progress aggregates only the owner's completed `StudySessions` (never planned `StudyPlanBlocks`).
- `ReminderProcessor_IsIdempotentSkipsCompletedTasksAndKeepsInboxOwnerScoped`: Verifies reminders are idempotent and completed tasks suppress reminder delivery.

### Accessibility, Compatibility & Regression Checks
- **E2E Browser Suite (`app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js`):** Exercises registration/login, J1 search/filter, J2 task creation, J3 edit/status/delete, Kanban, Calendar, Courses, Exams, Study Planner, Focus Timer, Notifications, responsive viewports (`375x812`, `390x844`, `1280x800`), `/` keyboard shortcut, and zero `pageerror` exceptions.
- **CI Regression Gate (`.github/workflows/taskmate-ci.yml`):** Automatically runs `dotnet restore`, `dotnet build --configuration Release`, `node --check` on all frontend and test JS files, `dotnet test`, and headless Chromium Playwright tests on pushes and pull requests.
- **Hosted regression evidence:** GitHub Actions run [50333360158](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50333360158) completed successfully for commit `82661de68ff402fc4028542f2e417771a01a30dc`. It completed restore, Release build (0 warnings / 0 errors), JavaScript syntax checks, **52/52 .NET tests passed**, and **4/4 Playwright Chromium E2E tests passed**. This run verifies the source code at that commit; later changes on `main` in this documentation-only pass do not change application code.
- **Local setup rehearsal:** Still requires a fresh local checkout on a team member's machine. Record the OS, .NET SDK version, exact commands, startup URL, test output, and warnings in `local-setup-rehearsal.md`; do not infer local success from hosted CI.

---

## 2. Insufficient-Evidence Diagnosis Case (M4 Requirement)
- **Symptom / Initial Report:** A student reports: *"I saved a task with a due date for tomorrow, and notifications are enabled, but I received 0 notifications in my inbox (`GET /api/notifications` returned `200 OK` with an empty list)."*
- **Why Initial Evidence Is Insufficient:**
  1. An HTTP `200 OK` from `GET /api/notifications` only proves the inbox endpoint responded; it does not show whether a `Reminders` row was created, whether its `ScheduledAtUtc` was already due, or whether the task's `DueDate` was treated as `23:59:59Z` (end-of-day UTC).
  2. Without the database `Reminders` row state (`Pending`, `Sent`, `Cancelled`), the task's `Status` (`Completed` tasks suppress reminders), the `NotificationPreferences` row, and `ReminderBackgroundService` logs, it is impossible to distinguish between: (a) a reminder not yet due, (b) a suppressed reminder due to `Status = Completed`, (c) disabled preferences, or (d) a background worker failure.
- **Further Evidence Needed to Isolate Root Cause:**
  1. Query `Tasks` (`DueDate`, `Status`), `NotificationPreferences` (`TaskRemindersEnabled`), and `Reminders` (`ScheduledAtUtc`, `Status`, `ProcessedAtUtc`, `IdempotencyKey`) for that user.
  2. Capture `ReminderBackgroundService` / `ReminderProcessor` structured logs around the expected trigger window.
  3. Compare current UTC time (`TimeProvider.System.GetUtcNow()`) against `DueDate` end-of-day UTC minus 24 hours.

---

## 3. Open Defects & Next Actions
1. **Local Windows Application Control (`0x800711C7`):** Prevents running `dotnet test` locally on unsigned assemblies under `D:\`; **Next Action:** Run full test suite in GitHub Actions CI or sign/whitelist the local build output directory.
2. **Deferred V2 Enhancements (from `README.md`):** Task subtasks, recurrence, file attachments, richer analytics charts, profile/settings page, and automated DB backup/restore; **Next Action:** Track as post-course backlog items outside M5 scope.
