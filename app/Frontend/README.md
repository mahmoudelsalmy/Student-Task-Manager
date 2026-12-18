# TaskMate Full Application frontend

The original Full Application is a single-page application built with plain HTML, CSS, and JavaScript. ASP.NET Core serves it directly at `/`; there is no separate frontend server or frontend build step.

## Files

| File | Purpose |
|---|---|
| `index.html` | Full Application markup, sign-in/register views, workspace views, and accessible controls. |
| `app.js` | Application state, event handling, API requests, and rendering for the SPA. |
| `tokens.css` and `styles.css` | Design tokens, themes, responsive layout, and component styles. |
| `theme-init.js` | Applies the saved theme before the page paints. |
| `fonts/` | Self-hosted Inter font; SIL Open Font License is included. |

## Rules

- Keep the original Full Application as the only browser interface. Do not add a second MVC/Razor UI or a landing page.
- Keep JavaScript external; the Content Security Policy blocks inline scripts.
- Keep API requests same-origin and send the JWT bearer token for protected API routes.
- Validate all submitted data on the server; browser validation is supplementary only.
- Destructive actions must ask for confirmation.
- Preserve keyboard navigation, visible labels, responsive behavior, and both light and dark themes.
