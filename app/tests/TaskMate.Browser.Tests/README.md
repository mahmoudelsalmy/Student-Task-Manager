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
on the Kanban board, calendar deadline and exam links, linked study-plan block CRUD, weekly
study-goal CRUD, focus timer controls and preference persistence, server-side route protection,
theme persistence, and rendering of every protected MVC screen.
