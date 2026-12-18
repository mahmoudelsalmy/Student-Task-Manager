# Final Submission Gate — TaskMate

**Status:** NOT READY FOR FINAL TAG until every blocking item below is evidenced.  
**Repository:** `mahmoudelsalmy/Student-Task-Manager`  
**Course:** CSE362c / CSE5531 — Fall 2026

This file separates work already implemented from proof that only the project team can honestly produce. Never replace an outstanding item with an assumed pass.

## A. Team-owned blockers

- [x] Instructor approval for the Education / Academic Productivity domain confirmed by the project owner on 2026-12-18.
- [ ] Attach the written approval message or a verifiable reference to the submission evidence (administrative evidence still pending).
- [ ] Confirm the complete team roster and student IDs in `docs/REPORT.md`.
- [ ] Record each member's actual contribution and which cross-layer journey they can explain.
- [ ] Perform a clean checkout setup on a team machine and complete `evidence/quality/local-rehearsal-template.md` (hosted CI clean-checkout/build is already verified, but is not the team's local rehearsal).
- [x] Record the manual UI/API/security/responsive/keyboard checks actually executed on 2026-12-18 in [manual verification record](../evidence/quality/manual-verification-record-2026-12-18.md).
- [ ] Complete any remaining manual runbook cases and attach original local screenshots, redacted HTTP traces, and supporting artifacts; CI browser screenshots are attached separately as automated evidence.
- [x] Prepare the M4 insufficient-evidence diagnosis worksheet and decision table; [live exercise remains blocked/not executed](../evidence/quality/m4-insufficient-evidence-diagnostic.md).
- [ ] Run the app, create a record, stop the process, restart it, sign in again, and complete `evidence/quality/database-restart-template.md`.
- [ ] Capture genuine UI screenshots from the final local build. Do not substitute mockups or screenshots from a different revision.
- [ ] Capture redacted HTTP traces for J1/J2/J3 and at least one rejected request.
- [ ] Execute the manual server-validation matrix and record actual status codes/results.
- [ ] Perform keyboard/focus/accessibility review and record observations, including issues found.
- [ ] Perform manual security demonstrations for unauthenticated access, cross-user access, rate limiting, and response headers. Redact all credentials and tokens.
- [ ] Build and review the actual presentation slide deck; ensure team roster and final revision are correct.
- [ ] Rehearse the demo and verify that each member can explain their own contribution.

## B. Repository/automation gate

- [x] J1/J2/J3 implementation and API contract documented.
- [x] Server-side validation and SQLite/EF persistence implemented.
- [x] Automated host-restart persistence test exists.
- [x] xUnit and Playwright test suites exist.
- [x] CI runs restore, Release build, JS syntax checks, .NET tests, and Chromium E2E tests.
- [x] CI path filters include documentation and evidence changes.
- [x] Direct cross-user course-read isolation is covered by `Courses_AreOwnedByTheCreatingUser` in the xUnit integration suite (foreign user's `GET /api/courses/{id}` returns 404); the suite passed in CI run 50381182809.
- [x] Hosted clean checkout, restore/build/test, and Chromium/Firefox/WebKit Playwright E2E passed in CI run [50381182809](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50381182809); this does not substitute for the team's local rehearsal.
- [x] Run CI successfully on the exact documentation candidate commit `3c75fd9d2a7b1ccc9a88b37aa4dc367a12aa52c7` after the evidence/checklist update; see run 50383734015.
- [ ] Review the exact final commit and create a version tag only after section A is complete.
- [ ] Record the final tag and full commit SHA in `docs/PRESENTATION.md` and `docs/REPORT.md`.

## C. Evidence quality rules

1. Every manual record must include date, machine/OS, app revision, exact steps, expected result, actual result, and artifact path.
2. Mark a test **PASS** only after it was actually run. Use **FAIL** or **BLOCKED** honestly otherwise.
3. Redact Authorization headers, JWTs, passwords, cookies, signing keys, email addresses that identify real people, and real student data.
4. Keep automated CI output separate from manual local evidence.
5. If a result is ambiguous, record what evidence is missing; do not guess a root cause.

## D. Verified CI evidence

- [x] CI completed successfully on 2026-12-18 for exact candidate commit `3c75fd9d2a7b1ccc9a88b37aa4dc367a12aa52c7`: [workflow run 50383734015](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50383734015).
- [x] Restore, Release build, frontend/browser-test JavaScript syntax checks, and the .NET test suite passed.
- [x] Playwright end-to-end suite passed across the configured Chromium, Firefox, and WebKit projects.
- [x] Browser evidence artifact uploaded: [taskmate-browser-evidence](https://api.github.com/repos/mahmoudelsalmy/Student-Task-Manager/actions/artifacts/17265720824/zip) (artifact ID `17265720824`, retained until 2027-01-17).
- [x] This CI run tested the exact repository commit containing this evidence/checklist update. Any subsequent repository change requires another CI run before tagging.

## D. Existing automated baseline (not final release evidence)

The previously verified CI run is [50338268996](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50338268996), on commit `fdafb762250bcb84f7860f97b2bad6e0b8c58412`. It reported 33/33 .NET tests and 5/5 Playwright tests passing. It predates the current documentation-only head and is not a CI result for a future final tag.
