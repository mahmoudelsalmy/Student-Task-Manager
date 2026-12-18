# Manual SQLite Persistence Across Restart

**Status: NOT PERFORMED — automated test coverage does not complete this manual demonstration.**

- Date/time:
- Team member:
- Commit SHA:
- OS and .NET SDK:
- Database path (do not upload a database containing real personal data):

## Procedure

1. Start TaskMate from the tested checkout.
2. Register/sign in using a synthetic test account.
3. Create a uniquely named task and record its non-sensitive title/ID.
4. Verify it appears in J1 and capture a redacted screenshot.
5. Stop the application process cleanly.
6. Confirm the SQLite file remains present and record its file size/timestamp (do not expose private database contents).
7. Restart the same application against the same database file.
8. Sign in again and retrieve the task.
9. Confirm the task's title/status/course link are unchanged.

| Observation | Before shutdown | After restart | Result |
|---|---|---|---|
| Synthetic task ID/title | | | |
| Status | | | |
| Linked course (if used) | | | |
| Database file exists | | | |

- Actual result (PASS/FAIL/BLOCKED):
- Screenshot/log paths:
- Notes/issues:
- Reviewer/sign-off:

Never include real student information, passwords, JWTs, or cookies.
