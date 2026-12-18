import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rmSync } from "node:fs";

const baseURL = process.env.TASKMATE_BASE_URL || "http://127.0.0.1:5055";
const databasePath = join(tmpdir(), "taskmate-playwright-" + process.pid + ".db");
rmSync(databasePath, { force: true });
rmSync(databasePath + "-shm", { force: true });
rmSync(databasePath + "-wal", { force: true });

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.js",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL,
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } }
  ],
  webServer: {
    command: "dotnet run --project ../../backend/TaskMate.Web/TaskMate.Web.csproj --configuration Release --no-build --no-launch-profile --urls http://127.0.0.1:5055",
    url: baseURL + "/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ASPNETCORE_ENVIRONMENT: "Testing",
      ASPNETCORE_URLS: "http://127.0.0.1:5055",
      ConnectionStrings__DefaultConnection: "Data Source=" + databasePath + ";Cache=Shared;Foreign Keys=True",
      Authentication__Jwt__Issuer: "TaskMate.Browser.Tests",
      Authentication__Jwt__Audience: "TaskMate.Browser.Tests",
      Authentication__Jwt__SigningKey: "taskmate-browser-test-signing-key-at-least-32-bytes-long"
    }
  }
});
