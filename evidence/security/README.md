# Security Evidence

## Threats and implemented controls

| Threat | Implemented control | Source |
|---|---|---|
| Weak password storage | Salted PBKDF2-HMAC-SHA256 and constant-time hash comparison | `Services/PasswordHasher.cs` |
| Credential stuffing/brute force | Per-IP fixed-window rate limit on authentication endpoints | `Program.cs` |
| Forged or expired JWT | Issuer, audience, signing key, lifetime validation and bounded clock skew | `Program.cs` |
| Production secret misuse | Production rejects short or local-development signing keys | `Program.cs` |
| Cross-user IDOR | API queries and mutations scoped to authenticated user; linked references checked for ownership | API controllers/services/repositories |
| XSS/clickjacking/MIME sniffing | Restrictive same-origin CSP, output encoding/DOM text APIs, and security response headers | `Program.cs`, `Frontend/app.js` |
| Secret leakage | Local-only development configuration and ignore rules; synthetic seed identities | `.gitignore`, `appsettings.json`, `seed.sql` |

The application has one browser interface (the original SPA) and JWT bearer API authentication. No MVC cookie authentication or MVC return-url flow is used.

## Automated verification
- Unauthenticated API access: `TaskEndpoints_RequireAuthentication` and corresponding study/notification tests.
- Cross-user task access: `Tasks_AreCreatedAndVisibleOnlyToTheirOwner`.
- Course ownership and invalid references: `Courses_AreOwnedByTheCreatingUser` and task/course relationship tests.
- Password hashing and malformed hashes: `PasswordHasherTests`.
- Invalid auth requests and duplicate registration: `Register_RejectsInvalidRequest`, `AuthFlow_RegistersLogsInAndProtectsUserTasks`.

## Evidence still to attach
Store redacted HTTP request/response traces and test output under this folder. Never include JWTs, passwords, cookies, production signing keys, or real student data. For each denial, record the expected status and the actual stored data state. CI is reproducible automated evidence, but a concise manual security demonstration is still required.
