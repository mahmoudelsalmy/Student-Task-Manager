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
- **Defect:** In the original Full Application SPA, `bindEvents()` registered listeners on optional plan-block controls that are absent from the original root markup. The first missing element caused a null-reference exception and stopped the rest of the event binding, including the `/` search shortcut.
- **Before:** CI run [50330889050](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50330889050) showed browser E2E failures.
- **Fix:** Commit [dc9179862d14d4e809146e6599541718d6651d16](https://github.com/mahmoudelsalmy/Student-Task-Manager/commit/dc9179862d14d4e809146e6599541718d6651d16) uses optional chaining when registering listeners for optional elements. It does not change the original HTML, CSS, or design.
- **After:** Browser E2E passed in [50332762894](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50332762894) and [50333360158](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50333360158).

## 5. Manual Evidence Still Required
The automated browser checks are regression evidence, not a substitute for the team's own screenshots or manual accessibility review. Before submission, add dated artifacts under this folder:
- `screenshots/desktop-full-application.png` — original root SPA at a desktop viewport.
- `screenshots/mobile-full-application.png` — original root SPA at a narrow viewport.
- `screenshots/j1-search-filter.png`, `j2-create-success.png`, `j3-update-status.png` — visible user journeys.
- `accessibility/manual-keyboard-check.md` — actual Tab/Shift+Tab/Enter/Space/Escape and focus-order observations, including any defects found.

Do not create empty or illustrative screenshots and do not mark manual checks complete until performed.
