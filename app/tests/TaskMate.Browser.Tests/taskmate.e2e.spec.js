import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

async function registerUser(page, returnUrl = "/Tasks") {
  await page.goto("/Account/Register?returnUrl=" + encodeURIComponent(returnUrl));
  await expect.poll(() => page.evaluate(() => typeof window.taskMateAuthReady)).toBe("object");
  await page.getByLabel("Full name").fill("TaskMate Browser Tester");
  await page.getByLabel("Email address").fill("browser-" + randomUUID() + "@example.com");
  await page.getByLabel("Password").fill("Strong-password-123!");
  await page.getByRole("button", { name: "Create my account" }).click();

  // The authenticated user lands in the original SPA, which is the single
  // primary application surface. Legacy MVC URLs remain compatibility links.
  await expect(page).toHaveURL(new URL("/", page.url()).toString());
  await expect(page.locator("#app-view")).toBeVisible();
  await expect(page.locator("#auth-view")).toBeHidden();
  await expect(page.locator("#profile-name")).toContainText("TaskMate Browser Tester");
  await expect(page.locator("body")).toHaveAttribute("data-server-authenticated", "false");
  await expect(page.locator("#task-list")).toBeVisible();
}
async function registerSpaUser(page) {
  await page.goto("/");
  await expect(page.locator(".skip-link")).toHaveAttribute("href", "#auth-main");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Your name").fill("TaskMate SPA Tester");
  await page.getByLabel("Email address").fill("spa-" + randomUUID() + "@example.com");
  await page.locator("#auth-password").fill("Strong-password-123!");
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.locator("#app-view")).toBeVisible();
  await expect(page.locator(".skip-link")).toHaveAttribute("href", "#main-content");
}

test("MVC registration opens the original SPA and completes the task lifecycle", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerUser(page);

  const taskTitle = "Browser task " + randomUUID();
  await page.locator("#add-task-panel").click();
  await expect(page.locator("#task-dialog")).toBeVisible();
  await page.locator("#task-title").fill(taskTitle);
  await page.locator("#task-description").fill("Created by the browser end-to-end suite.");
  await page.locator("#task-priority").selectOption("High");
  await page.locator("#task-save").click();

  let task = page.locator(".task-row").filter({ hasText: taskTitle });
  await expect(task).toBeVisible();
  await expect(task.locator(".priority-pill")).toHaveText("High");

  await task.getByRole("button", { name: "Edit " + taskTitle }).click();
  await expect(page.locator("#task-dialog")).toBeVisible();
  await page.locator("#task-title").fill(taskTitle + " updated");
  await page.locator("#task-save").click();
  task = page.locator(".task-row").filter({ hasText: taskTitle + " updated" });
  await expect(task).toBeVisible();

  await task.getByRole("button", { name: /Mark .* complete/ }).click();
  await expect(task).toHaveClass(/is-complete/);

  await task.getByRole("button", { name: "Delete " + taskTitle + " updated" }).click();
  await expect(page.locator("#confirm-dialog")).toBeVisible();
  await page.locator("#confirm-ok").click();
  await expect(page.locator(".task-row").filter({ hasText: taskTitle + " updated" })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("legacy MVC routes keep their authentication boundary and return users to the original SPA", async ({ page }) => {
  await page.goto("/Tasks");
  await expect(page).toHaveURL(/\/Account\/Login\?returnUrl=/);
  await registerUser(page);

  for (const path of ["/Tasks", "/Courses", "/Exams", "/Planning/Calendar", "/Planning/Board", "/Planning/Planner", "/StudyPage", "/Notifications"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new URL("/", page.url()).toString());
    await expect(page.locator("#app-view")).toBeVisible();
  }
});

test("the original frontend signs in and opens the student workspace", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await registerSpaUser(page);
  await expect(page.locator("#nav-total")).toHaveText("0");
  await expect(page.locator("#focus-clock")).toHaveText("25:00");
  await expect(page.getByRole("button", { name: /Notifications/ })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("legacy URL redirects to the primary original SPA and same-origin API", async ({ page }) => {
  const legacyResponse = await page.goto("/legacy");
  expect(legacyResponse?.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#auth-view")).toBeVisible();
  await expect(page.locator("#app-view")).toBeAttached();

  const appScript = await page.request.get("/app.js");
  expect(appScript.status()).toBe(200);
  const healthResponse = await page.request.get("/api/health");
  expect(healthResponse.status()).toBe(200);
  expect(await healthResponse.json()).toMatchObject({ status: "ok", service: "TaskMate API" });
});



test("loads notification preferences and persists changes", async ({ page }) => {
  await registerSpaUser(page);
  await page.locator('[data-view="notifications"]').click();
  await expect(page.locator("#notifications-panel")).toBeVisible();
  const taskPreference = page.locator("#task-reminders-enabled");
  const examPreference = page.locator("#exam-reminders-enabled");
  await expect(taskPreference).toBeChecked();
  await expect(examPreference).toBeChecked();
  await taskPreference.uncheck();
  await page.locator("#notification-preferences button[type=submit]").click();
  await expect(page.locator("#toast")).toContainText("Reminder preferences saved.");
  await page.reload();
  await page.locator('[data-view="notifications"]').click();
  await expect(taskPreference).not.toBeChecked();
  await expect(examPreference).toBeChecked();
  await expect(page.locator("#notification-empty")).toBeVisible();
});


test("primary frontend remains usable at a narrow viewport with accessible auth controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#auth-view")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Create account" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.locator("#auth-password")).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("authentication screen supports keyboard access and has named form controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  // The skip link is the first keyboard stop and remains visible when focused.
  await page.keyboard.press("Tab");
  const skipLink = page.locator(".skip-link");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveAttribute("href", "#auth-main");

  const unnamedControls = await page.locator(
    "#auth-view input:visible, #auth-view button:visible, #auth-view a:visible"
  ).evaluateAll(elements => elements.filter(element => {
    const text = (element.getAttribute("aria-label") || element.innerText || "").trim();
    const labelledBy = element.getAttribute("aria-labelledby");
    const hasLabel = element.labels?.length > 0;
    const hasTitle = Boolean(element.getAttribute("title"));
    return !text && !labelledBy && !hasLabel && !hasTitle;
  }).map(element => element.outerHTML));

  expect(unnamedControls).toEqual([]);
  await page.keyboard.press("Enter");
  await expect(page.locator("#auth-main")).toBeFocused();
});
