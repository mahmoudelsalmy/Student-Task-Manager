# Security Evidence (`evidence/security/`)

## 1. Threat Model & Implemented Controls

| Threat | Implemented Control | Location |
|---|---|---|
| Weak password storage / credential stuffing | Salted PBKDF2-HMAC-SHA256 with 600,000 iterations and constant-time comparison (`CryptographicOperations.FixedTimeEquals`) | `app/backend/TaskMate.Web/Services/PasswordHasher.cs` |
| Brute-force registration/login | Fixed-window per-IP rate limiting (`auth` policy: 10 req/min in non-Testing environments, `429 Too Many Requests`) | `app/backend/TaskMate.Web/Program.cs` |
| Forged or weak JWT tokens in Production | Validates issuer, audience, signature, and lifetime (`ClockSkew = 30s`); Production startup refuses `local-development-only*` signing keys or `< 32` byte keys | `app/backend/TaskMate.Web/Program.cs` |
| Cross-user data access (IDOR) | Every query and mutation scopes by authenticated `UserId` (`GetUserId()`) and validates ownership of linked `CourseId` / `TaskId` | `TasksController`, `TaskService`, `TaskRepository`, `StudySessionService`, `ExamsController`, `StudyGoalsController`, `StudyPlanController`, `NotificationsController` |
| Session hijacking / CSRF on MVC cookie | Cookie marked `HttpOnly = true`, `SameSite = Lax`, `SecurePolicy = Always` in Production | `app/backend/TaskMate.Web/Program.cs` |
| Open redirect on login `returnUrl` | `AccountController` validates local `returnUrl` and rejects external URLs | `app/backend/TaskMate.Web/Controllers/MVC/AccountController.cs` |
| XSS / clickjacking / MIME sniffing | Restrictive same-origin CSP and security headers configured in middleware; JS escapes dynamic HTML (`esc(...)`) and uses `textContent` | `app/backend/TaskMate.Web/Program.cs`, `app/Frontend/*.js` |
| Secrets in source control | No production secrets, passwords, or API keys committed; `seed.sql` uses synthetic `@example.edu` accounts | `.gitignore`, `appsettings.json` |

## 2. Verification Evidence (Automated Security Tests)
The tests below are repository-level automated evidence. For final submission, retain the successful CI run link and add redacted HTTP traces or test output demonstrating expected denials/statuses and absence of cross-user data. Never include JWTs, passwords, cookies, or personal data in submitted evidence.
- **Authentication enforcement:** `TaskEndpoints_RequireAuthentication`, `StudyEndpoints_RequireAuthentication`, `NotificationEndpoints_RequireAuthentication`, `ProtectedMvcPages_RedirectToLoginOnTheServer`, `MigratedMvcPages_RequireAuthentication`.
- **Cross-user isolation (IDOR):** `Tasks_AreCreatedAndVisibleOnlyToTheirOwner`, `Courses_AreOwnedByTheCreatingUser`, `Tasks_CanLinkToOwnedCourse_RejectForeignCourse_AndClearLinkOnCourseDelete`, `StudyGoals_TrackWeeklyOwnerSessionProgressAndValidateCourseOwnership`, `GetTask_DoesNotReturnAnotherUsersTask`, `UpdateTask_ReturnsNullForTaskOwnedByAnotherUser`, `DeleteTask_OnlyDeletesTaskOwnedByRequestingUser`.
- **Password & redirect hardening:** `Hash_ProducesSaltedHash_AndVerifiesCorrectPassword`, `Verify_RejectsIncorrectPassword`, `Verify_RejectsMalformedHash`, `Login_RejectsExternalReturnUrl`.
