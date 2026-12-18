import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { test, expect } from "@playwright/test";

await mkdir("test-results/evidence", { recursive: true });

async function registerInSpa(page) {
  await page.goto("/");
  await expect(page.locator("#auth-view")).toBeVisible();
  await page.locator("#register-tab").click();
  await page.locator("#auth-name").fill("TaskMate Browser Tester");
  await page.locator("#auth-email").fill("browser-" + randomUUID() + "@example.com");
  await page.locator("#auth-password").fill("Strong-password-123!");
  await page.locator("#auth-submit").click();

  await expect(page.locator("#app-view")).toBeVisible();
  await expect(page.locator("#welcome-title")).toBeVisible();
}

test("registers on the Full Application SPA and completes J1, J2, J3 task lifecycle", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await registerInSpa(page);

  const taskTitle = "SPA task " + randomUUID();
  const secondTitle = "Second task " + randomUUID();
  const updatedTitle = taskTitle + " - updated";

  // J2 — Create task
  await page.locator("#add-task-top").click();
  await expect(page.locator("#task-dialog")).toBeVisible();
  await page.locator("#task-title").fill(taskTitle);
  await page.locator("#task-description").fill("Created in the Full Application SPA.");
  await page.locator("#task-save").click();

  await expect(page.locator("#task-list")).toContainText(taskTitle);
  await page.screenshot({ path: "test-results/evidence/j2-create-task.png", fullPage: true });

  // Create a second task to test J1 search & filter
  await page.locator("#add-task-top").click();
  await page.locator("#task-title").fill(secondTitle);
  await page.locator("#task-save").click();
  await expect(page.locator("#task-list")).toContainText(secondTitle);

  // J1 — Keyboard '/' shortcut focuses search and narrows visible tasks
  await page.locator("#main-content").click();
  await page.keyboard.press("/");
  await expect(page.locator("#task-search")).toBeFocused();
  await page.locator("#task-search").fill(taskTitle);
  await expect(page.locator("#task-list")).toContainText(taskTitle);
  await expect(page.locator("#task-list")).not.toContainText(secondTitle);
  await page.screenshot({ path: "test-results/evidence/j1-search-filter.png", fullPage: true });

  await page.locator("#clear-filters").click();
  await expect(page.locator("#task-list")).toContainText(secondTitle);

  // J3 — Review, update, and delete task
  const taskRow = page.locator("#task-list > *").filter({ hasText: taskTitle });
  await taskRow.getByRole("button", { name: /Edit/i }).click();
  await expect(page.locator("#task-dialog")).toBeVisible();
  await page.locator("#task-title").fill(updatedTitle);
  await page.locator("#task-save").click();

  const updatedRow = page.locator("#task-list > *").filter({ hasText: updatedTitle });
  await expect(updatedRow).toBeVisible();
  await page.screenshot({ path: "test-results/evidence/j3-update-task.png", fullPage: true });

  await updatedRow.getByRole("button", { name: /Delete/i }).click();
  await expect(page.locator("#confirm-dialog")).toBeVisible();
  await page.locator("#confirm-ok").click();
  await expect(page.locator("#task-list")).not.toContainText(updatedTitle);

  // Theme toggle & logout
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.locator("#logout-button").click();
  await expect(page.locator("#auth-view")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("taskmate.accessToken"))).toBeNull();

  expect(pageErrors).toEqual([]);
});

test("navigates across Courses, Kanban, Calendar, Planner, Exams, and Focus timer without errors", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await registerInSpa(page);

  // Create a course
  await page.locator('button[data-view="courses"]').click();
  await expect(page.locator("#courses-panel")).toBeVisible();
  await page.locator("#add-course").click();
  await page.locator("#course-name").fill("Software Engineering");
  await page.locator("#course-code").fill("CSE362");
  await page.locator('#course-form button[type="submit"]').click();
  await expect(page.locator("#course-list")).toContainText("Software Engineering");

  // Visit Kanban, Calendar, Planner, Exams, and Study views
  for (const view of ["kanban", "calendar", "planner", "exams", "study", "all"]) {
    await page.locator(`button[data-view="${view}"]`).click();
  }

  await expect(page.locator(".tasks-panel")).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("supports responsive narrow (375px) and wide (1280px) layouts without horizontal overflow", async ({ page }) => {
  await registerInSpa(page);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "test-results/evidence/mobile-375px.png", fullPage: true });
  const narrowOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(narrowOverflow).toBe(false);

  await page.setViewportSize({ width: 1280, height: 800 });
  const wideOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(wideOverflow).toBe(false);
});

test("serves the Full Application at / and the API health endpoint", async ({ page }) => {
  const rootResponse = await page.goto("/");
  expect(rootResponse?.status()).toBe(200);
  await expect(page.locator("#auth-view")).toBeVisible();

  const appScript = await page.request.get("/app.js");
  expect(appScript.status()).toBe(200);

  const healthResponse = await page.request.get("/api/health");
  expect(healthResponse.status()).toBe(200);
  expect(await healthResponse.json()).toMatchObject({ status: "ok", service: "TaskMate API" });
});

test("provides keyboard skip navigation and labeled authentication/task forms", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();

  await page.locator("#register-tab").click();
  const authLabels = await page.locator("#auth-form").evaluate(form =>
    Array.from(form.querySelectorAll("input:not([type=hidden]), select, textarea"))
      .filter(element => element.offsetParent !== null)
      .every(element => element.labels?.length > 0 || Boolean(element.getAttribute("aria-label")))
  );
  expect(authLabels).toBe(true);

  await page.locator("#auth-name").fill("Accessibility Tester");
  await page.locator("#auth-email").fill("a11y-" + randomUUID() + "@example.com");
  await page.locator("#auth-password").fill("Strong-password-123!");
  await page.locator("#auth-submit").click();
  await expect(page.locator("#app-view")).toBeVisible();

  await page.locator("#add-task-top").click();
  const taskLabels = await page.locator("#task-form").evaluate(form =>
    Array.from(form.querySelectorAll("input:not([type=hidden]), select, textarea"))
      .filter(element => element.offsetParent !== null)
      .every(element => element.labels?.length > 0 || Boolean(element.getAttribute("aria-label")))
  );
  expect(taskLabels).toBe(true);
});
