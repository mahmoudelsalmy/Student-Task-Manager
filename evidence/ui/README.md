# UI, Interaction, and Accessibility Evidence

## Implemented interface
The original Full Application SPA in `app/Frontend/` is served directly at `/`. The alternative MVC/Razor interface has been removed. The SPA uses semantic landmarks, labeled forms and dialogs, a skip link, native keyboard-operable controls, light/dark themes, and responsive CSS.

## Automated browser checks
Playwright in `app/tests/TaskMate.Browser.Tests/taskmate.e2e.spec.js` verifies:
- Registration and the J1/J2/J3 task lifecycle.
- Courses and navigation across Kanban, Calendar, Planner, Exams, and Study views.
- Narrow (375px) and wide (1280px) viewport overflow checks.
- Root SPA and API health availability.

The CI workflow also saves actual Playwright screenshots under the test-results artifact:
- `j1-search-filter.png`
- `j2-create-task.png`
- `j3-update-task.png`
- `mobile-375px.png`

Download the actual generated captures from the [successful CI run artifact](https://github.com/mahmoudelsalmy/Student-Task-Manager/actions/runs/50338268996/artifacts/17244348803). These are automated browser captures, not a substitute for the team's manual screenshots or accessibility review.

## M2 defect: diagnosed and fixed
The original SPA attempted to register listeners on optional controls absent from the markup. A null-reference exception stopped later event binding, including the keyboard search shortcut. The fix added null-safe listener registration without changing the original HTML/CSS/design. See commit `dc9179862d14d4e809146e6599541718d6651d16`; before/after CI evidence is recorded in the project history.

## Manual checks still required
Record actual observations in `accessibility/manual-keyboard-check.md`:
- Tab and Shift+Tab focus order, visible focus, and skip-link behavior.
- Enter/Space activation and Escape dialog dismissal.
- Labels and accessible names for forms/buttons.
- Narrow and wide layout review using a real browser.
- Any issues found and their resolution.

Do not claim a manual check was performed unless a team member actually performed and recorded it.
