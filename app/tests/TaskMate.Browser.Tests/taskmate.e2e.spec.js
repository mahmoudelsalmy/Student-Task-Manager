import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

async function registerUser(page, returnUrl = "/Tasks") {
  await page.goto("/Account/Register?returnUrl=" + encodeURIComponent(returnUrl));
  await expect.poll(() => page.evaluate(() => typeof window.taskMateAuthReady)).toBe("object");
  await page.getByLabel("Full name").fill("TaskMate Browser Tester");
  await page.getByLabel("Email address").fill("browser-" + randomUUID() + "@example.com");
  await page.getByLabel("Password").fill("Strong-password-123!");
  await page.getByRole("button", { name: "Create my account" }).click();

  const expectedUrl = new URL(returnUrl, page.url()).toString();
  await expect(page).toHaveURL(expectedUrl);
  await expect(page.getByRole("heading", {
    name: returnUrl === "/StudyPage" ? "Focus timer" : "My tasks"
  })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-server-authenticated", "true");
  await expect(page.locator("form[data-auth-logout]")).toBeVisible();
}

test("registers a user and completes the task lifecycle", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  await expect(page.locator("#auth-view")).toBeVisible();
  await registerUser(page);

  const taskTitle = "Browser test task " + randomUUID();
  const updatedTitle = taskTitle + " - updated";

  await page.locator('[data-create-form] input[name="title"]').fill(taskTitle);
  await page.locator('[data-create-form] textarea[name="description"]').fill("Created by the Playwright end-to-end suite.");
  await page.getByRole("button", { name: "Add task" }).click();

  let taskCard = page.locator(".mvc-record").filter({ hasText: taskTitle });
  await expect(taskCard).toBeVisible();
  await expect(page.locator("[data-feedback]")).toHaveText("Task created.");

  await taskCard.locator("select[data-status]").selectOption("InProgress");
  await expect(page.locator("[data-feedback]")).toHaveText("Task status updated.");

  taskCard = page.locator(".mvc-record").filter({ hasText: taskTitle });
  await taskCard.getByRole("button", { name: "Edit" }).click();
  await expect(page.locator('[data-create-form] input[name="title"]')).toHaveValue(taskTitle);
  await page.locator('[data-create-form] input[name="title"]').fill(updatedTitle);
  await page.getByRole("button", { name: "Save changes" }).click();

  taskCard = page.locator(".mvc-record").filter({ hasText: updatedTitle });
  await expect(taskCard).toBeVisible();
  await expect(page.locator("[data-feedback]")).toHaveText("Changes saved.");

  page.once("dialog", dialog => dialog.accept());
  await taskCard.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: updatedTitle })).toHaveCount(0);
  await expect(page.locator("[data-feedback]")).toHaveText("Task deleted.");

  const themeToggle = page.locator("[data-theme-toggle]");
  await themeToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(themeToggle).toHaveText("Light mode");

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#auth-view")).toBeVisible();
  await expect(page.locator("#app-view")).toBeHidden();

  await page.goto("/Tasks");
  await expect(page).toHaveURL(/\/Account\/Login\?returnUrl=/);
  expect(pageErrors).toEqual([]);
});

test("the original frontend signs in and opens the student workspace", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Your name").fill("TaskMate SPA Tester");
  await page.getByLabel("Email address").fill("spa-" + randomUUID() + "@example.com");
  await page.getByLabel("Password").fill("Strong-password-123!");
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.locator("#app-view")).toBeVisible();
  await expect(page.locator("#nav-total")).toHaveText("0");
  await expect(page.locator("#focus-clock")).toHaveText("25:00");
  await expect(page.getByRole("button", { name: /Notifications/ })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("serves the original SPA and same-origin API during the MVC migration", async ({ page }) => {
  const legacyResponse = await page.goto("/legacy");
  expect(legacyResponse?.status()).toBe(200);
  await expect(page.locator("#auth-view")).toBeVisible();
  await expect(page.locator("#app-view")).toBeAttached();

  const appScript = await page.request.get("/app.js");
  expect(appScript.status()).toBe(200);
  const healthResponse = await page.request.get("/api/health");
  expect(healthResponse.status()).toBe(200);
  expect(await healthResponse.json()).toMatchObject({ status: "ok", service: "TaskMate API" });
});

test("all protected MVC screens render for an authenticated user without JavaScript errors", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page);

  const screens = [
    { path: "/Tasks", heading: "My tasks" },
    { path: "/Courses", heading: "Courses" },
    { path: "/Exams", heading: "Exams" },
    { path: "/Planning/Calendar", heading: "Calendar" },
    { path: "/Planning/Board", heading: "Kanban board" },
    { path: "/Planning/Planner", heading: "Study planner" },
    { path: "/StudyPage", heading: "Focus timer" }
  ];

  for (const screen of screens) {
    await page.goto(screen.path);
    await expect(page.locator("body")).toHaveAttribute("data-requires-auth", "true");
    await expect(page.locator("body")).toHaveAttribute("data-server-authenticated", "true");
    await expect(page.locator(".mvc-page h1", { hasText: screen.heading })).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  expect(pageErrors).toEqual([]);
});


function dateOnly(daysAhead = 1) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const value = date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0");
  return { value, date };
}

function localDateTime(daysAhead = 2, hour = 10) {
  const { date } = dateOnly(daysAhead);
  date.setHours(hour, 0, 0, 0);
  return date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0") + "T" +
    String(hour).padStart(2, "0") + ":00";
}

async function showCalendarMonthFor(page, date) {
  await page.goto("/Planning/Calendar");
  const current = new Date();
  if (date.getMonth() !== current.getMonth() || date.getFullYear() !== current.getFullYear()) {
    await page.locator("[data-month-next]").click();
  }
  await expect(page.locator(".mvc-calendar-grid")).toBeVisible();
}

test("creates and edits courses and exams, then displays an exam in the calendar", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page);

  const courseName = "Browser Course " + randomUUID();
  const updatedCourseName = courseName + " Updated";
  await page.goto("/Courses");
  await page.locator('[data-create-form] input[name="name"]').fill(courseName);
  await page.locator('[data-create-form] input[name="code"]').fill("E2E401");
  await page.locator('[data-create-form] input[name="instructor"]').fill("Browser Instructor");
  await page.locator('[data-create-form] input[name="semester"]').fill("Fall 2026");
  await page.getByRole("button", { name: "Add course" }).click();

  let courseCard = page.locator(".mvc-record").filter({ hasText: courseName });
  await expect(courseCard).toBeVisible();
  await expect(page.locator("[data-feedback]")).toHaveText("Course created.");

  await courseCard.getByRole("button", { name: "Edit" }).click();
  await page.locator('[data-create-form] input[name="name"]').fill(updatedCourseName);
  await page.getByRole("button", { name: "Save changes" }).click();
  courseCard = page.locator(".mvc-record").filter({ hasText: updatedCourseName });
  await expect(courseCard).toBeVisible();
  await expect(courseCard.locator(".mvc-course-swatch")).toHaveCSS("background-color", "rgb(100, 116, 139)");
  await expect(page.locator("[data-feedback]")).toHaveText("Changes saved.");

  const examTitle = "Browser Exam " + randomUUID();
  const examDateTime = localDateTime(2, 10);
  const examDate = new Date(examDateTime);
  await page.goto("/Exams");
  await page.locator('[data-create-form] input[name="title"]').fill(examTitle);
  await page.locator('[data-create-form] input[name="scheduledAtUtc"]').fill(examDateTime);
  await page.locator('[data-create-form] input[name="durationMinutes"]').fill("90");
  const examCourseSelect = page.locator('[data-create-form] select[name="courseId"]');
  const examCourseOption = examCourseSelect.locator("option").filter({ hasText: updatedCourseName });
  await expect(examCourseOption).toHaveCount(1);
  await examCourseSelect.selectOption(await examCourseOption.getAttribute("value"));
  await page.locator('[data-create-form] input[name="location"]').fill("E2E Hall");
  await page.getByRole("button", { name: "Schedule exam" }).click();

  let examCard = page.locator(".mvc-record").filter({ hasText: examTitle });
  await expect(examCard).toBeVisible();
  await expect(page.locator("[data-feedback]")).toHaveText("Exam created.");

  await examCard.getByRole("button", { name: "Edit" }).click();
  await expect(page.locator('[data-create-form] select[name="courseId"]')).toHaveValue(/.+/);
  await page.locator('[data-create-form] input[name="location"]').fill("Updated E2E Hall");
  await page.getByRole("button", { name: "Save changes" }).click();
  examCard = page.locator(".mvc-record").filter({ hasText: examTitle });
  await expect(examCard).toContainText("Updated E2E Hall");
  await expect(page.locator("[data-feedback]")).toHaveText("Changes saved.");

  const distantExamTitle = "Distant Browser Exam " + randomUUID();
  const distantExamDateTime = localDateTime(42, 10);
  await page.locator('[data-create-form] input[name="title"]').fill(distantExamTitle);
  await page.locator('[data-create-form] input[name="scheduledAtUtc"]').fill(distantExamDateTime);
  await page.locator('[data-create-form] input[name="durationMinutes"]').fill("60");
  await page.locator('[data-create-form] select[name="courseId"]').selectOption("");
  await page.locator('[data-create-form] input[name="location"]').fill("Distant Hall");
  await page.getByRole("button", { name: "Schedule exam" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: distantExamTitle })).toBeVisible();

  await showCalendarMonthFor(page, examDate);
  const calendarExam = page.locator(".mvc-calendar-event").filter({ hasText: examTitle });
  await expect(calendarExam).toBeVisible();
  await expect(calendarExam).toHaveAttribute("href", /\/Exams\?edit=/);
  await expect(page.locator(".mvc-calendar-event").filter({ hasText: distantExamTitle })).toHaveCount(0);

  await page.goto("/Exams");
  for (const title of [examTitle, distantExamTitle]) {
    const card = page.locator(".mvc-record").filter({ hasText: title });
    page.once("dialog", dialog => dialog.accept());
    await card.getByRole("button", { name: "Delete" }).click();
    await expect(page.locator(".mvc-record").filter({ hasText: title })).toHaveCount(0);
  }

  await page.goto("/Courses");
  courseCard = page.locator(".mvc-record").filter({ hasText: updatedCourseName });
  page.once("dialog", dialog => dialog.accept());
  await courseCard.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: updatedCourseName })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("moves a task on the Kanban board and opens its calendar deadline", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page);

  const taskTitle = "Board and calendar task " + randomUUID();
  const due = dateOnly(1);
  await page.goto("/Tasks");
  await page.locator('[data-create-form] input[name="title"]').fill(taskTitle);
  await page.locator('[data-create-form] input[name="dueDate"]').fill(due.value);
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: taskTitle })).toBeVisible();

  await page.goto("/Planning/Board");
  const moveTask = page.locator('select[data-status][aria-label="Move ' + taskTitle + '"]');
  await expect(moveTask).toBeVisible();
  await moveTask.selectOption("InProgress");
  const inProgressColumn = page.locator(".mvc-kanban-column").filter({
    has: page.getByRole("heading", { name: "In progress" })
  });
  await expect(inProgressColumn.locator(".mvc-kanban-card").filter({ hasText: taskTitle })).toBeVisible();

  await showCalendarMonthFor(page, due.date);
  const deadline = page.locator(".mvc-calendar-event").filter({ hasText: taskTitle });
  await expect(deadline).toBeVisible();
  await expect(deadline).toHaveAttribute("href", /\/Tasks\?edit=/);
  await deadline.click();
  await expect(page).toHaveURL(/\/Tasks\?edit=/);
  await expect(page.locator('[data-create-form] input[name="title"]')).toHaveValue(taskTitle);

  const taskCard = page.locator(".mvc-record").filter({ hasText: taskTitle });
  page.once("dialog", dialog => dialog.accept());
  await taskCard.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: taskTitle })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("creates, edits and deletes a linked study planner block", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page);

  const courseName = "Planner Course " + randomUUID();
  const taskTitle = "Planner Task " + randomUUID();
  const blockTitle = "Planned Study Block " + randomUUID();
  const updatedBlockTitle = blockTitle + " Updated";

  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset + 8, 10, 0, 0, 0);
  const targetDate = target.getFullYear() + "-" +
    String(target.getMonth() + 1).padStart(2, "0") + "-" +
    String(target.getDate()).padStart(2, "0");
  const targetValue = targetDate + "T10:00";

  await page.goto("/Courses");
  await page.locator('[data-create-form] input[name="name"]').fill(courseName);
  await page.getByRole("button", { name: "Add course" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: courseName })).toBeVisible();

  await page.goto("/Tasks");
  await page.locator('[data-create-form] input[name="title"]').fill(taskTitle);
  await page.locator('[data-create-form] select[name="courseId"]').selectOption({ label: courseName });
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: taskTitle })).toBeVisible();

  const deadlineTitle = "Planner Deadline " + randomUUID();
  await page.locator('[data-create-form] input[name="title"]').fill(deadlineTitle);
  await page.locator('[data-create-form] input[name="dueDate"]').fill(targetDate);
  await page.locator('[data-create-form] select[name="courseId"]').selectOption({ label: courseName });
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.locator(".mvc-record").filter({ hasText: deadlineTitle })).toBeVisible();

  await page.goto("/Planning/Planner");
  await expect(page.locator(".mvc-planner-days")).toBeVisible();
  await page.locator("[data-week-next]").click();
  await page.waitForLoadState("networkidle");

  await page.locator('[data-create-form] input[name="title"]').fill(blockTitle);
  await page.locator('[data-create-form] input[name="startsAt"]').fill(targetValue);
  await page.locator('[data-create-form] input[name="durationMinutes"]').fill("60");
  await page.locator('[data-create-form] select[name="courseId"]').selectOption({ label: courseName });
  const linkedTaskSelect = page.locator('[data-create-form] select[name="taskId"]');
  await expect(linkedTaskSelect.locator("option").filter({ hasText: taskTitle })).toHaveCount(1);
  await linkedTaskSelect.selectOption({ label: taskTitle });
  await expect(page.locator(".mvc-planner-day-summary").filter({ hasText: "45 min suggested" })).toBeVisible();
  await page.getByRole("button", { name: "Add study block" }).click();

  let block = page.locator(".mvc-planner-entry.is-planned").filter({ hasText: blockTitle });
  await expect(block).toBeVisible();
  await expect(block).toContainText(courseName);
  await expect(block).toContainText(taskTitle);
  await expect(page.locator("[data-feedback]")).toHaveText("Study block scheduled.");

  await block.getByRole("button", { name: "Edit" }).click();
  await page.locator('[data-create-form] input[name="title"]').fill(updatedBlockTitle);
  await page.getByRole("button", { name: "Save changes" }).click();
  block = page.locator(".mvc-planner-entry.is-planned").filter({ hasText: updatedBlockTitle });
  await expect(block).toBeVisible();
  await expect(page.locator("[data-feedback]")).toHaveText("Study block updated.");

  page.once("dialog", dialog => dialog.accept());
  await block.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".mvc-planner-entry.is-planned").filter({ hasText: updatedBlockTitle })).toHaveCount(0);
  await expect(page.locator("[data-feedback]")).toHaveText("Study block deleted.");
  expect(pageErrors).toEqual([]);
});

test("tracks weekly goals and persists focus timer controls and preferences", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page, "/StudyPage");
  await page.goto("/StudyPage");
  const userKey = await page.locator("body").getAttribute("data-user-key");
  expect(userKey).toBeTruthy();

  const goalTitle = "Weekly Goal " + randomUUID();
  const updatedGoalTitle = goalTitle + " Updated";
  await page.locator('[data-goal-form] input[name="title"]').fill(goalTitle);
  await page.locator('[data-goal-form] input[name="targetMinutesPerWeek"]').fill("90");
  await page.getByRole("button", { name: "Add goal" }).click();

  let goalCard = page.locator(".mvc-goal-card").filter({ hasText: goalTitle });
  await expect(goalCard).toBeVisible();
  await expect(page.locator("[data-goal-feedback]")).toHaveText("Weekly goal saved.");
  await expect(goalCard.getByRole("progressbar")).toBeVisible();

  await goalCard.getByRole("button", { name: "Edit" }).click();
  await page.locator('[data-goal-form] input[name="title"]').fill(updatedGoalTitle);
  await page.locator('[data-goal-form] input[name="targetMinutesPerWeek"]').fill("120");
  await page.getByRole("button", { name: "Save changes" }).click();
  goalCard = page.locator(".mvc-goal-card").filter({ hasText: updatedGoalTitle });
  await expect(goalCard).toBeVisible();
  await expect(page.locator("[data-goal-feedback]")).toHaveText("Weekly goal saved.");

  page.once("dialog", dialog => dialog.accept());
  await goalCard.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".mvc-goal-card").filter({ hasText: updatedGoalTitle })).toHaveCount(0);

  await page.locator('[data-short-minutes]').fill("1");
  await page.locator('[data-short-minutes]').press("Tab");
  await page.locator("[data-mode]").selectOption("short");
  await expect(page.locator("[data-clock]")).toHaveText("01:00");
  await page.locator("[data-notes]").fill("Persist timer settings after navigation.");
  await page.locator("[data-start]").click();
  await expect(page.locator("[data-pause]")).toBeEnabled();
  await expect(page.locator("[data-timer-status]")).toContainText("break is underway");
  await page.locator("[data-pause]").click();
  await expect(page.locator("[data-timer-status]")).toHaveText("Timer paused.");
  expect(await page.evaluate(key => sessionStorage.getItem("taskmate.mvcPomodoro." + key), userKey)).not.toBeNull();

  await page.reload();
  await expect(page.locator("[data-mode]")).toHaveValue("short");
  await expect(page.locator("[data-clock]")).toHaveText(/^0[01]:[0-5][0-9]$/);
  await expect(page.locator("[data-notes]")).toHaveValue("Persist timer settings after navigation.");
  await page.locator("[data-start]").click();
  await expect(page.locator("[data-pause]")).toBeEnabled();
  await page.locator("[data-pause]").click();
  await page.locator("[data-reset]").click();
  await expect(page.locator("[data-clock]")).toHaveText("01:00");
  await expect(page.locator("[data-timer-status]")).toHaveText("Timer reset.");
  expect(pageErrors).toEqual([]);
});


test("loads notification preferences and persists changes", async ({ page }) => {
  await registerUser(page);
  await page.goto("/");
  const notificationsCard = page.locator(".mvc-feature-card").filter({ hasText: "Notifications" });
  await expect(notificationsCard).toBeVisible();
  await notificationsCard.click();
  await expect(page).toHaveURL(/\/Notifications$/);
  await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();
  await expect(page.locator(".mvc-header")).toHaveCSS("display", "flex");
  await expect(page.locator(".mvc-page")).toHaveCSS("display", "grid");
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileColumns = await page.locator(".mvc-form-grid").evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length
  );
  expect(mobileColumns).toBe(1);
  const taskPreference = page.locator('input[name="taskRemindersEnabled"]');
  const examPreference = page.locator('input[name="examRemindersEnabled"]');
  await expect(taskPreference).toBeChecked();
  await expect(examPreference).toBeChecked();
  await taskPreference.uncheck();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.locator("[data-preferences-feedback]")).toHaveText("Reminder preferences saved.");
  await page.reload();
  await expect(taskPreference).not.toBeChecked();
  await expect(examPreference).toBeChecked();
  await expect(page.locator("[data-unread-count]")).toContainText("0 unread notifications");
});
