# UI & Interaction Evidence (`evidence/ui/`)

## 1. Semantic HTML, Labeled Forms, and Accessibility
- **Semantic landmarks & headings:** The Full Application SPA (`app/Frontend/index.html`) uses semantic `<aside>`, `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<dialog>`, and `<form>` elements with hierarchical headings (`<h1>`, `<h2>`, `<h3>`) and a skip link (`<a class="skip-link" href="#main-content">`).
- **Labeled forms:** All authentication, task, course, exam, study-goal, and study-plan inputs are associated with explicit `<label for="...">` elements or `aria-label` attributes.
- **Keyboard behavior:**
  - Pressing `/` focuses `#task-search` in the main workspace.
  - All interactive controls (buttons, tabs, selects, theme toggle, modal dialogs) are native HTML controls reachable via `Tab`/`Enter`/`Space`/`Escape`.

## 2. Responsive Layouts (Narrow & Wide Widths)
- **CSS Architecture:** `app/Frontend/tokens.css` and `app/Frontend/styles.css` define CSS custom properties for light/dark themes and responsive grid/flex breakpoints (including mobile `#mobile-menu` drawer).
- **Verified viewports (Playwright):**
  - **Narrow (mobile):** `375x812` — `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow).
  - **Wide (desktop):** `1280x800` — multi-column dashboard/board/planner layouts render with zero horizontal overflow.
- **Automated browser tests:** `app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js`:
  - `registers on the Full Application SPA and completes J1, J2, J3 task lifecycle`
  - `navigates across Courses, Kanban, Calendar, Planner, Exams, and Focus timer without errors`
  - `supports responsive narrow (375px) and wide (1280px) layouts without horizontal overflow`
  - `serves /api/health, /app.js, and /legacy compatibility route`

## 3. Client-Side State & Event Architecture (`event -> state -> derived data -> rendered interface`)
See [INTERACTION_STATE_PLAN.md](../../docs/INTERACTION_STATE_PLAN.md) for the explicit `state` object in `app/Frontend/app.js` and how `loadTasks`, `refreshDashboard`, `renderPlanningView`, and `pomodoro` derive UI state from server responses.

## 4. M2 Defect Diagnosed and Fixed (Before / After)
- **Defect:** Navigation event binding mismatch and notification route assertion failure on MVC navigation (`81b58b9`, `21fbc28`, and PR #5 recorded in `docs/AUDIT_AND_ROADMAP.md`).
- **Before:** Clicking navigation/feature cards or asserting the notification route after navigation failed when the client route/event handler did not match the MVC controller route `/Notifications`.
- **After:** Navigation event binding was corrected across shared MVC views and `taskmate.e2e.spec.js` verified `/Notifications` navigation, rendering, and preference persistence end-to-end without `pageerror` exceptions.
