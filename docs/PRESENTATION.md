# TaskMate — Presentation & Demo Script (M5)

## 1. Version record
- Repository: `mahmoudelsalmy/Student-Task-Manager`
- Approved domain: Education / Academic Productivity (instructor approval confirmed by project owner on 2026-12-18; attach written reference)
- Final tag/hash: **Pending final local rehearsal, evidence, roster, and final CI run.**
- Team roster: **Pending team confirmation.**

## 2. Slide plan
1. **Title and team:** TaskMate, course, approved ServiceHub domain, team roster.
2. **Problem and scope:** Student workload fragmentation; J1, J2, J3.
3. **Architecture:** Original SPA at `/`, ASP.NET Core 10 Web API, JWT, EF Core, SQLite.
4. **Cross-layer journey:** Task form → POST → validation/ownership → SQLite → 201 → refreshed SPA.
5. **Data and persistence:** ER/schema overview, migrations, seed data, restart-survival test.
6. **Quality:** Positive/negative/business-rule tests, Playwright, responsive checks, CI.
7. **Security:** Password hashing, JWT validation, rate limiting, owner isolation, CSP/security headers.
8. **Diagnosis and lessons:** M2 null-safe event binding fix; M4 insufficient-evidence reminder diagnosis; limitations.

## 3. Four-minute demo script
1. Start from a clean checkout using the tested commands in `app/README.md`; open the printed local URL.
2. Register a synthetic student account and show the authenticated Full Application.
3. **J1:** Search and filter tasks; show the GET request and owner-scoped response.
4. **J2:** Create a task; show the POST request, server validation, `201 Created`, and the rendered task.
5. **J3:** Edit the task or change its status; show the PUT request and updated record. Show a cross-user request denied with `404`.
6. Stop and restart the server; sign in again and verify the task remains.
7. Show the 375px responsive layout, keyboard navigation, and final CI evidence.

## 4. Manual test preparation
Follow [Manual Test Runbook](MANUAL_TEST_RUNBOOK.md) and show only tests actually executed on the final candidate revision. Capture genuine UI screenshots and redact all credentials/tokens from HTTP evidence.

## 5. Defense preparation
Each member should be able to explain one feature from browser event through API/controller, server validation/business logic, persistence, response, and rendered state. Replace the roster placeholders in `docs/REPORT.md` and this file before submission. Do not tag a final release until the team has completed local setup rehearsal and attached real evidence.
