# Evidence bundle

This folder is reserved for reproducible course evidence.

- UI/ — wide/narrow screenshots, keyboard/focus and form-label checks.
- HTTP/ — redacted request/response examples for J1, J2 and J3.
- Validation/ — valid and invalid server-side submissions with response bodies.
- Database/ — schema/migration details, before/after rows and restart-persistence output.
- Quality/ — unit, integration, browser, compatibility and regression test output.
- Security/ — authentication, owner-isolation, rate-limit, antiforgery and security-header verification.
- Diagnosis/ — insufficient-evidence case, evidence gathered, root cause and verified resolution.

Do not commit real passwords, JWTs, private student data, production database files, or unredacted logs. Use synthetic accounts and redact secrets.

Folders describe the evidence structure; they are not proof by themselves. Add files only after the corresponding check has actually been performed. See docs/REQUIREMENTS_TRACEABILITY.md.
