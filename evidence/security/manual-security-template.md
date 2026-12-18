# Manual Security Verification

**Status: NOT PERFORMED — automated tests and source review are separate evidence.**

- Date/time:
- Tester:
- Commit SHA:
- Environment:
- Synthetic test accounts:
- Redaction reviewer:

| Test | Procedure | Expected result | Actual result | PASS/FAIL/BLOCKED |
|---|---|---|---|---|
| Unauthenticated access | Request protected API without bearer token | `401 Unauthorized` | | |
| Invalid/expired token | Send invalid/expired token | `401 Unauthorized` | | |
| Cross-user read | User B requests User A task ID | `404 Not Found` | | |
| Cross-user update/delete | User B attempts mutation of User A task | `404 Not Found`; owner data unchanged | | |
| Auth rate limit | Repeated auth attempts from test client/IP | Configured `429` behavior | | |
| Security headers | Inspect root/API response headers | Configured CSP and security headers present | | |
| Production secret guard | Start Production with development/default signing key | Startup refuses unsafe key | | |

Attach redacted traces and logs only. Never commit bearer tokens, passwords, cookies, signing keys, or real user data. Record the exact observed response and state after each denied mutation.
