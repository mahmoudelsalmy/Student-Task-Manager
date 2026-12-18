# TaskMate — Presentation & Demo Script (M5)

## 1. Final Version Record
> **Before defense/submission:** Tag the final release and record the exact commit hash below.

- **Repository:** `Student-Task-Manager` (`main`)
- **Final Tag:** *(e.g., `v1.0-m5` — run `git tag -a v1.0-m5 -m "M5 final submission"`)*
- **Commit Hash:** *(run `git rev-parse HEAD` after final commit)*

---

## 2. Slide Outline (8 Slides)
1. **Title & Team:** TaskMate (CSE362c / CSE5531, Fall 2026), domain, team roster, final tag/hash.
2. **Problem & Scope:** Fragmented student tracking across notes/calendars; J1, J2, J3 overview.
3. **Architecture:** ASP.NET Core 10 MVC + Web API, EF Core 10 + SQLite, modular vanilla JS (`mvc-*.js`).
4. **Cross-Layer Journey (J2):** Browser form → `POST /api/tasks` → server validation & ownership check → SQLite → `201 Created` → updated UI.
5. **Data & Persistence:** 11-table schema (`schema.sql`), `seed.sql`, and host-restart survival test (`Persistence_DataSurvivesHostRestart`).
6. **Quality & Testing:** xUnit positive/negative/business-rule tests, Playwright E2E (desktop + mobile), CI workflow.
7. **Security Controls:** PBKDF2-HMAC-SHA256, JWT + MVC cookie separation, per-IP rate limiting, IDOR/ownership checks, CSP & `returnUrl` validation.
8. **Diagnosis & Lessons Learned:** M2 before/after navigation fix, M4 insufficient-evidence reminder diagnosis, limitations & next actions.

---

## 3. Concise Live Demo Script (~4 Minutes)
1. **Start App Locally:**
   ```powershell
   cd app
   dotnet run --project backend/TaskMate.Web/TaskMate.Web.csproj
   ```
   Open `http://localhost:5117`.
2. **Sign In / Register:** Register a new student on `/` (`#auth-view`) or sign in with the seeded account (`demo.student@example.edu` / `DemoStudent!2026` if `seed.sql` is loaded).
3. **J1 — Browse & Filter:** In the main workspace (`#app-view`), press `/` to trigger the keyboard search shortcut (`#task-search`), search by title, and filter by status/priority.
4. **J2 — Create & Negative Validation:** Click **New task** (`#add-task-top`), submit `#task-form` (`Title`, `Course`, `Due Date`, `Priority`, `Category`). Show network tab `POST /api/tasks` returning `201 Created` and the task appearing in `#task-list`.
5. **J3 — Review & Update:** Click **Kanban board** (`data-view="kanban"`) or edit the task in `#task-list`, move it from `ToDo` to `InProgress`, and show `PUT /api/tasks/{id}` returning `200 OK`.
6. **Restart Persistence Proof:** Stop the server (`Ctrl+C`), restart `dotnet run`, refresh `/`, sign in again, and confirm the task and its `InProgress` status survived the restart.
7. **Responsive & Security Highlight:** Toggle narrow viewport (`375px`) in DevTools to show 1-column responsive layout, and show `evidence/security/README.md` / cross-user isolation tests.
