# Manual Server-side Validation Matrix

**Status: NOT PERFORMED — fill with actual observed responses.**

- Commit SHA:
- Date/time:
- Tester:
- Synthetic account used:

| Case | Input/condition | Expected API result | Actual status/body | Database unchanged? | PASS/FAIL |
|---|---|---|---|---|---|
| Valid task | Valid required fields | `201 Created` | | | |
| Blank title | Empty/whitespace title | `400 Bad Request` | | | |
| Invalid enum | Unknown priority/status/category | `400 Bad Request` | | | |
| Invalid date | Malformed date | `400 Bad Request` | | | |
| Invalid page bounds | page/pageSize outside bounds | `400 Bad Request` | | | |
| Foreign course link | Course owned by another user | `400 Bad Request` | | | |
| Duplicate registration | Existing email | `409 Conflict` | | | |
| Invalid login | Wrong password | `401 Unauthorized` | | | |

Attach redacted request/response traces under `evidence/http/`. Confirm that rejected writes do not create or modify rows. Do not use real accounts or expose secrets.
