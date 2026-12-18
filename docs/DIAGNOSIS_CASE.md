# Insufficient-evidence diagnosis case

## Scenario
A student reports: "I clicked Save on a new task, but I cannot see the task in my list."

## Initial evidence (intentionally insufficient)
Only the user's description is available. It does **not** identify a root cause. Possibilities include:
- the browser did not send the request;
- server-side validation rejected the payload;
- authentication expired or was missing;
- the server accepted the request but the database write failed;
- the task was saved but a filter hides it;
- the UI failed to render the successful response.

Do not claim any one cause without further evidence.

## Additional evidence required
1. Browser Network panel: request URL, method, redacted payload, status, and response body.
2. Browser Console: JavaScript errors and UI state immediately after Save.
3. Server logs for the matching request, including validation or exception details. Never log passwords or bearer tokens.
4. Database query: whether the task row exists, its owner ID, title, and status.
5. Authenticated GET /api/tasks/{id} and GET /api/tasks requests, including filters and response bodies.
6. Reproduction with a clean synthetic account and no active filters.

## Diagnosis decision table

| Evidence | Supported conclusion | Next check |
|---|---|---|
| No POST request | Client event/validation path did not submit | Inspect submit handler, console, disabled state |
| 400 Bad Request | Server rejected payload | Read Problem Details and verify server rule |
| 401 Unauthorized | Request lacks valid authentication | Inspect token expiry and Authorization header without exposing token |
| 201 Created, row absent | Persistence outcome is inconsistent | Inspect database path, transaction and exception logs |
| 201 Created, row exists, filtered list omits it | Read/query/filter mismatch | Compare owner, filters and pagination |
| GET returns row but UI does not show it | Client state/rendering defect | Inspect response parsing, state update and render path |

## Reproducible evidence record
For the final demonstration, record the actual request/response, redacted server log excerpt, database query result, and verified fix. Include timestamps and commit hash. This document is a diagnosis exercise, not a claim that a specific production defect has occurred.
