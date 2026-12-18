# TaskMate browser end-to-end tests

These tests use Playwright and a real Chromium browser against TaskMate's original frontend and API.

## Run locally

From this directory:

    npm install
    npx playwright install chromium
    npm test

The Playwright web server configuration starts the ASP.NET Core application in the Testing
environment, uses a temporary SQLite database, and waits for the /api/health endpoint.
The server is stopped automatically after the test run.

The suite covers original frontend authentication, task/course/exam CRUD, task status changes
on the Kanban board, month-scoped calendar events, linked study-plan blocks (including tasks
without a due date), suggested study time, weekly study-goal CRUD, user-scoped focus timer
persistence, theme persistence, compatibility MVC route protection and pages, and API health.
