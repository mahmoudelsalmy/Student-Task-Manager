import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

async function registerUser(page, returnUrl = "/Tasks") {
  await page.goto("/Account/Register?returnUrl=" + encodeURIComponent(returnUrl));
  await expect.poll(() => page.evaluate(() => typeof window.taskMateAuthReady)).toBe("object");
  await page.getByLabel("Full name").fill("TaskMate Browser Tester");
  await page.getByLabel("Email address").fill("browser-" + randomUUID() + "@example.com");
  await page.getByLabel("Password").fill("Strong-password-123!");
  await page.getByRole("button", { name: "Create my account" }).click();

  await expect(page).toHaveURL(/\/Tasks$/);
  await expect(page.getByRole("heading", { name: "My tasks" })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-server-authenticated", "true");
  await expect(page.locator("form[data-auth-logout]")).toBeVisible();
}

test("registers a user and completes the task lifecycle", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your semester, organised." })).toBeVisible();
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
  await expect(page.locator("body")).toHaveAttribute("data-server-authenticated", "true");
  await expect(page.locator('form[data-auth-logout]')).toBeVisible();

  await page.locator('form[data-auth-logout] button[type="submit"]').click();
  await expect(page).toHaveURL(/\/Account\/Login$/);
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("taskmate.accessToken"))).toBeNull();

  await page.goto("/Tasks");
  await expect(page).toHaveURL(/\/Account\/Login\?returnUrl=/);
  expect(pageErrors).toEqual([]);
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
