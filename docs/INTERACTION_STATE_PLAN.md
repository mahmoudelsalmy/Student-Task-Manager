# Interaction and State Plan (M1 / M2)

## 1. Client-Side Architecture (`event -> state -> derived data -> rendered interface`)

TaskMate's Full Application SPA (`app/Frontend/index.html`, `app/Frontend/app.js`, `app/Frontend/theme-init.js`, `app/Frontend/tokens.css`, `app/Frontend/styles.css`) runs on `/` with zero external npm runtime dependencies.

### Explicit Application State (`app/Frontend/app.js`)
```js
const state = {
  token: sessionStorage.getItem("taskmate.accessToken"),
  user: null,
  authMode: "login",
  view: "all",
  page: 1,
  pageSize: 20,
  totalPages: 0,
  totalCount: 0,
  courses: [],
  searchTimer: null,
  planningDate: new Date(),
  loadId: 0,
  toastTimer: null,
  pomodoro: null,
  pomodoroTick: null,
};
```

### Functional Responsibilities inside `app.js` & `theme-init.js`
- **Theme Initialization (`theme-init.js`):** Applies saved light/dark `data-theme` before first paint to prevent FOUC.
- **Auth & Session (`setAuthMode`, `completeSignIn`, `signOut`, `api`):** Manages `#auth-form`, JWT bearer token in `sessionStorage`, and `401` session expiration handling.
- **Task Management (`loadTasks`, `createTaskRow`, `saveTask`, `updateTask`, `deleteTask`):** Handles J1 search/filter/pagination, J2 `#task-form` creation, and J3 edit/status/delete with `#confirm-dialog`.
- **Courses, Exams & Planning (`loadCourses`, `renderPlanningView`, `loadExamList`):** Renders Kanban columns, monthly calendar, 7-day study planner blocks, courses, and exams.
- **Focus Timer & Goals (`pomodoro`, `saveStudyGoal`):** Tracks Pomodoro intervals and persists completed study sessions (`POST /api/study/sessions`).

## 2. State Flow (J1, J2, J3)
1. **Event:** User submits `#task-form`, types in `#task-search` (or presses `/` shortcut), changes `#status-filter`, or clicks a status/edit/delete button in `#task-list`.
2. **State & API Call:** `app.js` updates `state.page` / `state.view`, calls `api("/api/tasks...", { method, body })` with `Authorization: Bearer <token>`, and displays loading/disabled feedback.
3. **Derived Data:** Dashboard totals (`#stat-total`, `#stat-completed`, `#stat-upcoming`, `#stat-overdue`, `#completion-percent`), pagination (`setPagination`), and Kanban/Calendar groupings are derived from the returned server records.
4. **Rendered Interface:** `createTaskRow`, `setEmptyState`, and `showToast` update the DOM safely via `textContent` and `replaceChildren(...)`.
