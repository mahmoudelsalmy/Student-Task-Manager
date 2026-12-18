# Manual Verification Record — TaskMate

**Record date:** 2026-12-18  
**Source revision tested:** `b94248c056a42d02d98714af6c3e1a982eb27d1b` (branch `audit/servicehub-compliance`)  
**Application:** Local TaskMate SPA and ASP.NET Core API  
**Record basis:** Results the project owner executed and reported during the working session. This record does not claim that screenshots or redacted HTTP captures have been committed; attach those original artifacts separately before final submission.

## Results

| Area | Actual observed result | Status |
|---|---|---|
| UI create | Created `Manual Test Task`; dashboard count changed from 5 to 6. | PASS |
| UI required-field validation | Blank title was blocked by browser required-field validation. This is client-side evidence only, not proof of server validation. | PASS (client-side only) |
| UI update | Updated task title and priority to High; success toast displayed. | PASS |
| UI delete | Confirmed deletion; task disappeared and count returned from 6 to 5. | PASS |
| Persistence after app restart | Existing five tasks remained after stopping and restarting the application; deleted task remained absent. | PASS |
| J1 search | Searching `ch6` returned one matching task. | PASS |
| Priority filter | High priority filter showed `ch1`. | PASS |
| Status progression | Changed `ch6` to Done; Completed count became 1 and completion percentage 20%. | PASS |
| Other SPA views | Kanban Board, Calendar, Study Planner, Courses, and Exams views were opened and inspected. | PASS (visual smoke check) |
| Responsive layout | Mobile screenshots were reviewed; cards/navigation appeared organized with no obvious horizontal overflow. | PASS (visual observation; exact viewport not recorded) |
| Keyboard access | Project owner reported Tab navigation, filters, Add task, form fields, Enter/Esc interactions working; visible focus was observed on search and status select. | PASS (operator-reported) |
| API register | Synthetic test account registration returned a token and user payload. | PASS |
| API create/read/update/delete | Created `API Test Task`, retrieved it, updated priority/description, deleted it with observed HTTP 204, then confirmed list count 0. | PASS |
| Server-side invalid input | Whitespace-only title POST returned HTTP 400 with title-required and non-whitespace validation errors; subsequent list count remained 0. | PASS |
| Authentication | Protected GET without bearer token returned HTTP 401. Wrong-password login returned 401; duplicate email registration returned 409. | PASS |
| Query validation | `page=0`, `pageSize=101`, overlong search, and `dueFrom > dueThrough` each returned HTTP 400. | PASS |
| Missing resource | GET for a nonexistent task ID returned HTTP 404. | PASS |
| Cross-user task isolation | User B read/update/delete attempts against User A's task each returned 404; User A's task remained present afterward. | PASS |
| Course ownership business rule | User B linking User A's course on task create/update returned HTTP 400. User A could link own course; deleting the course returned 204 and left the task with null CourseId. | PASS |
| Security response headers | Observed CSP, `nosniff`, `DENY`, `strict-origin-when-cross-origin`, and Permissions-Policy disabling camera/microphone/geolocation. | PASS |
| Authentication rate limiting | First 10 invalid login attempts returned 401; attempts 11–12 returned HTTP 429. | PASS |

## Not established by this session

- The blank-title browser test above does not replace server-side validation; the separate API 400 test is the server-side evidence.
- No observed result was provided for User B reading User A's course directly; that specific course-read isolation case is not marked tested.
- Exact OS/browser versions, viewport dimensions, tester identity, test timestamps, and complete local environment metadata were not captured in the record.
- SMTP delivery was reported as working by the project owner, but no redacted delivery log or test mailbox artifact was attached here.
- A fresh-checkout setup rehearsal and the full insufficient-evidence diagnosis exercise were not evidenced in this session.
- Screenshots were shown in the conversation, but are not included in this repository record. Add the original screenshots and redacted request/response captures under `evidence/ui/`, `evidence/http/`, `evidence/security/`, and `evidence/quality/` as appropriate.

## Redaction

Do not add bearer tokens, passwords, SMTP credentials, cookies, signing keys, personal email addresses, or real student data to this repository. One bearer token was accidentally shared during testing; it must not be reused or copied into evidence.
