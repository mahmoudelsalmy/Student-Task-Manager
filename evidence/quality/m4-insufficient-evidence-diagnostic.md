# M4 — Insufficient-Evidence Diagnosis Worksheet

**Status: PREPARED — NOT EXECUTED against a live/local test database.**  
**Scenario:** `GET /api/notifications` returns `200 OK`, but the signed-in user's inbox is empty.

## 1. What the HTTP response proves

A `200 OK` with an empty `items` array proves only that the authenticated inbox endpoint completed successfully and returned no notification rows visible to that user at request time. It does **not** prove that a reminder was scheduled, due, processed, delivered by email, or intentionally suppressed.

## 2. Collect evidence before assigning a cause

Record these values for the same synthetic test user and the same task/exam:

| Evidence | Required observation |
|---|---|
| Source record | Task/exam ID, owner match, due date or scheduled exam instant, current status |
| Preferences | `taskRemindersEnabled` / `examRemindersEnabled` for that owner |
| Reminder row | `SourceType`, `SourceId`, `Kind`, `TargetAtUtc`, `ScheduledAtUtc`, `Status`, `IdempotencyKey`, `CreatedAtUtc`, `ProcessedAtUtc` |
| Clock | Current UTC time at the time of the API request and worker execution |
| Worker | Whether `IReminderProcessor.ProcessAsync` ran; relevant redacted logs/errors |
| Inbox | Whether a `Notifications` row exists for that reminder ID and owner |
| Email (if enabled) | Redacted delivery log and test-mailbox receipt; email delivery is distinct from in-app inbox persistence |

Do not copy JWTs, passwords, email addresses, cookies, signing keys, or real student data into this worksheet.

## 3. Interpret the evidence

| Observed facts | Supported diagnosis |
|---|---|
| No reminder row; source record is outside the scheduler's horizon or does not meet scheduling rules | No reminder is scheduled yet / source is not eligible. Inspect the scheduler's date window and source status. |
| Reminder is `Pending` and `ScheduledAtUtc` is later than current UTC | Pending / not yet due. A successful empty inbox is expected at this moment. |
| Reminder is `Pending`, `ScheduledAtUtc <= now`, but worker has not run or logs show it did not run | Due but not processed; investigate worker execution/hosting and logs. |
| Reminder is `Cancelled` with `ProcessedAtUtc` | Processor suppressed it. Check disabled user preferences, missing/changed source record, completed task, or changed target time. |
| Reminder is `Sent` and a notification row exists for the same owner/reminder | In-app notification was created; investigate inbox filters, owner identity, or client rendering/cache. |
| Reminder is `Sent` but no notification row exists | Inconsistent state requiring database/transaction/log inspection; do not infer email success or a specific cause. |
| Email log says sent but no notification row exists | Email channel result does not prove in-app inbox persistence; inspect the notification write and subsequent save. |
| Notification row exists but belongs to another user | Ownership/data-association defect candidate; preserve redacted evidence and investigate authorization/data integrity. |

## 4. TaskMate implementation facts to use during diagnosis

- The notifications API scopes inbox rows to the authenticated user's ID.
- The processor schedules eligible non-completed tasks with due dates in its 30-day horizon. Date-only task due dates are treated as end-of-day UTC; the reminder is scheduled 24 hours earlier. **Do not change this scheduling behavior as part of this diagnosis.**
- Upcoming exams are considered within a 90-day horizon and can receive 24-hour and/or one-hour reminders according to their remaining time.
- The processor selects only reminders with status `Pending` and `ScheduledAtUtc <= now`.
- Disabled preferences or a source record that is missing, completed, or no longer matches its reminder target can cause a reminder to be cancelled.
- A notification row is created when a due reminder is processed and no notification already exists for it; the reminder is then marked `Sent`.
- Email is a separate optional path controlled by configuration. An inbox `200 OK` does not confirm SMTP delivery.

## 5. Execution record

This worksheet is a prepared diagnostic procedure, not a claim that the M4 exercise was performed.

- Date/time:
- Tester:
- Commit SHA:
- Synthetic user alias (no real email):
- Task/exam alias and status:
- Current UTC time:
- Reminder row observations:
- Worker log observations:
- Notification row observation:
- Email observation (if enabled):
- Evidence artifact paths:
- Diagnosis supported by evidence:
- Remaining unknowns:
- Result: BLOCKED until the above live observations are recorded.

## 6. Relevant implementation and tests

- Processor: `app/backend/TaskMate.Web/Services/ReminderProcessor.cs`
- Inbox API: `app/backend/TaskMate.Web/Controllers/API/NotificationsController.cs`
- Automated processor coverage: `ReminderProcessor_IsIdempotentSkipsCompletedTasksAndKeepsInboxOwnerScoped` in `app/tests/TaskMate.Api.Tests/NotificationApiTests.cs`

Automated processor tests establish covered code behavior under test conditions; they do not substitute for collecting live worker/database evidence for the specific M4 incident scenario.
