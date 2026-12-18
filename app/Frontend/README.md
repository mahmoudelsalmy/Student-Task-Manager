# TaskMate frontend

The frontend is plain HTML, CSS, and JavaScript served by the ASP.NET Core MVC host. There is no framework or frontend build step.

## Entry points and files

| File | Purpose |
|---|---|
| `index.html` and `app.js` | Original Full Application single-page application, served directly at `/` (and `/legacy` for compatibility). |
| `tokens.css` and `styles.css` | Design tokens, themes, components, and the original Full Application layout styles. |
| `mvc.css` | Layout and components specific to supporting Razor MVC pages. |
| `mvc-auth.js` | MVC cookie/JWT session bootstrap, expiry handling, and sign-in/sign-out form behavior for supporting MVC routes. |
| `mvc-theme.js` and `theme-init.js` | Persistent light/dark preference and pre-paint theme selection. |
| `mvc-dashboard.js`, `mvc-pages.js` | Dashboard data and task/course/exam CRUD interactions. |
| `mvc-extra-pages.js`, `mvc-board.js`, `mvc-study.js` | Calendar, study planner, Kanban board, focus timer, session history, and study goals. |
| `fonts/` | Self-hosted Inter (SIL OFL 1.1, licence included). |

## Rules

- Add shared colours to both themes in `tokens.css`, then check text contrast (at least 4.5:1).
- Keep JavaScript external. The Content Security Policy blocks inline scripts; dynamically generated colour swatches and progress widths use style attributes, allowed by the narrowly scoped `style-src-attr 'unsafe-inline'` directive.
- Every visible control must call a working API or perform a documented navigation action.
- Destructive actions must ask for confirmation.
- Keep API calls same-origin and preserve bearer-token authorization for API routes; the MVC cookie is only for server-rendered MVC routes.
- Theme preference is stored in `localStorage` under `taskmate.theme` (`light` or `dark`).
- Keep `/` mapped to the original Full Application SPA. `/legacy` remains a compatibility alias to the same entry point; do not replace the root experience with a separate landing page or MVC redesign.
