# Project Rules, Milestones, and Evidence Checklist

Follow official course announcements for exact dates and any updates. The project owner confirmed instructor approval for the Education / Academic Productivity domain on 2026-12-18; attach the written approval or reference before final submission.

## M0 — Approved scope and setup
- [x] Instructor approval confirmed by project owner on 2026-12-18 (written reference still to attach).
- [ ] Add confirmed team roster and individual contributions in `docs/REPORT.md`.
- [x] Repository and one-page scope established.
- [x] J1, J2, and J3 defined.

## M1 — Interface and interaction plan
- [x] Original Full Application SPA is the only interface; responsive HTML/CSS is in `app/Frontend/`.
- [x] Labeled forms, semantic landmarks, and keyboard-accessible native controls are implemented.
- [x] Client state and event flow documented in `docs/INTERACTION_STATE_PLAN.md`.
- [x] Meaningful repository history maintained.

## M2 — Client interaction
- [x] Event → state → derived data → rendered interface implemented in `app/Frontend/app.js`.
- [x] UI responsibilities and state flow documented.
- [x] Optional-element event-binding defect diagnosed and fixed; before/after commits and CI links recorded in `evidence/ui/README.md`.

## M3 — Browser/server integration
- [x] HTTP routes, methods, status codes, and server-side validation implemented.
- [x] SQLite persistence and EF Core migrations implemented.
- [x] Automated host-restart persistence test exists: `Persistence_DataSurvivesHostRestart`.
- [x] Playwright covers a complete J1/J2/J3 journey.
- [ ] Team to perform a manual local restart demonstration and attach redacted evidence.

## M4 — Quality and security
- [x] Positive, negative, and business-rule tests exist.
- [x] Responsive browser checks and CI regression workflow exist; Chromium, Firefox, and WebKit are configured in Playwright (latest matrix result must pass before release).
- [x] JWT, password hashing, rate limiting, ownership, CSP, and security headers implemented.
- [x] Insufficient-evidence diagnosis and required follow-up evidence documented.
- [ ] Manual keyboard/focus/accessibility review and its observations to be attached.
- [ ] Redacted HTTP traces, validation results, database before/after evidence, and security test output to be attached.

## M5 — Final submission
- [ ] Clean local setup rehearsal from a fresh checkout; record OS, .NET version, commands, URL, and test output.
- [ ] Attach genuine UI screenshots and reproducible HTTP/validation/database/security evidence.
- [ ] Complete report with roster, individual contributions, and written approval reference.
- [ ] Create and review the actual slide deck and demo script.
- [ ] Ensure every member can explain their own contribution and one complete cross-layer journey.
- [ ] Run CI successfully on the exact final commit.
- [ ] Only then create the final version tag and record its commit hash.

## Evidence locations
- `evidence/ui/`
- `evidence/http/`
- `evidence/validation/`
- `evidence/quality/`
- `evidence/security/`

Do not mark manual evidence complete based only on README descriptions or hosted CI.


## Final evidence policy

The checkboxes above describe implementation status and remaining team-owned proof. A README, source-code assertion, or hosted CI run is not a manual observation. Keep every manual record marked **NOT PERFORMED** until a team member runs it and records the actual result, date, environment, and artifact path.

Use the reproducible record templates:
- [Local setup rehearsal](../evidence/quality/local-rehearsal-template.md)
- [Database restart demonstration](../evidence/quality/database-restart-template.md)
- [HTTP request/response traces](../evidence/http/http-trace-template.md)
- [Server validation matrix](../evidence/validation/manual-validation-template.md)
- [Manual accessibility review](../evidence/ui/accessibility-review-template.md)
- [Manual security checks](../evidence/security/manual-security-template.md)

The manual execution steps are in [Manual Test Runbook](MANUAL_TEST_RUNBOOK.md). The final release gate is maintained in [Final Submission Checklist](FINAL_SUBMISSION_CHECKLIST.md). Do not create a final tag while any blocking team-owned item remains open.
