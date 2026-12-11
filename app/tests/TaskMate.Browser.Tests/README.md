# TaskMate browser end-to-end tests

These tests use Playwright and a real Chromium browser against the MVC application.

## Run locally

From this directory:

    npm install
    npx playwright install chromium
    npm test

The Playwright web server configuration starts the ASP.NET Core application in the Testing
environment, uses a temporary SQLite database, and waits for the /api/health endpoint.
The server is stopped automatically after the test run.

The suite covers registration, task creation/edit/status update/deletion, theme persistence,
logout, server-side route protection, and rendering of every protected MVC screen.
