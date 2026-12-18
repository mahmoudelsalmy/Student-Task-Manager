# Server-Side Validation & Persistence Evidence (`evidence/validation/`)

## 1. Server-Side Validation Controls
Browser validation is never trusted alone; all state-changing requests are validated on the server before database writes:
- **Registration & Login (`AuthController` / `AuthService`):**
  - Rejects blank names, malformed emails, and short passwords with `400 Bad Request` (`Register_RejectsInvalidRequest`).
  - Rejects duplicate emails with `409 Conflict` (`AuthFlow_RegistersLogsInAndProtectsUserTasks`).
- **Tasks (`TasksController` / `TaskService`):**
  - Trims text inputs, enforces allowed enum values (`TaskState`, `TaskPriority`, `TaskCategory`), validates query bounds (`page >= 1`, `1 <= pageSize <= 100`, `dueFrom <= dueThrough`), and rejects foreign `courseId` references with `400 Bad Request` (`Tasks_CanLinkToOwnedCourse_RejectForeignCourse_AndClearLinkOnCourseDelete`).
- **Courses (`CoursesController`):**
  - Rejects invalid hex color values with `400 Bad Request` (`Courses_RejectInvalidColor`).
- **Dashboard (`DashboardController`):**
  - Rejects malformed `today` query date strings with `400 Bad Request` (`Dashboard_RejectsDatesOutsideExpectedFormat`).
- **Study Sessions, Goals & Plan Blocks (`StudyController`, `StudyGoalsController`, `StudyPlanController`):**
  - Enforces UTC timestamps, duration bounds (1–240 minutes), no future study sessions, and ownership of referenced `courseId`/`taskId`.
- **Notifications (`NotificationsController`):**
  - Rejects out-of-range `limit` parameters with `400 Bad Request` (`NotificationInbox_RejectsOutOfRangeLimit`).

## 2. Database Persistence & Restart Survival
- **Database Engine:** SQLite via Entity Framework Core 10 (`TaskMateDbContext`), with migrations applied on startup (`Database.Migrate()`).
- **Schema & Seed:**
  - Full schema: `app/database/schema.sql` (11 tables including `__EFMigrationsHistory`, `Users`, `Courses`, `Tasks`, `StudySessions`, `Exams`, `StudyGoals`, `StudyPlanBlocks`, `NotificationPreferences`, `Reminders`, `Notifications`).
  - Reproducible synthetic seed data: `app/database/seed.sql`.
- **Restart Survival Verification:**
  - `ApiIntegrationTests.Persistence_DataSurvivesHostRestart` creates a course and task in one `WebApplicationFactory<Program>` host instance, disposes that host completely, starts a second host instance against the same SQLite file, logs in, and asserts that the stored task title, status, and linked `courseId` are returned intact.
