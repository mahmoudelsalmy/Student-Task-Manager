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

The suite covers account registration and logout, task/course/exam CRUD, task status changes
on the Kanban board, month-scoped calendar events, linked study-plan blocks (including tasks
without a due date), suggested study time, weekly study-goal CRUD, user-scoped focus timer
persistence, server-side route protection, theme persistence, every protected MVC screen, and
the retained legacy SPA plus the same-origin API health route.
