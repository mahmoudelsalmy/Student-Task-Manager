# Manual Keyboard, Focus, and Accessibility Review

**Status: NOT PERFORMED — automated Playwright checks are not a complete accessibility audit.**

- Date/time:
- Reviewer:
- Commit SHA:
- Browser/version:
- OS:
- Viewports reviewed:

| Check | Steps | Expected | Actual observation | PASS/FAIL/BLOCKED |
|---|---|---|---|---|
| Skip link | Load page, press Tab, activate skip link | Main content receives focus | | |
| Tab order | Tab through navigation/forms/dialogs | Logical order, no keyboard trap | | |
| Reverse order | Use Shift+Tab | Predictable reverse order | | |
| Visible focus | Navigate without mouse | Focus indicator always visible | | |
| Buttons/links | Activate with Enter/Space as appropriate | Native keyboard activation works | | |
| Dialog | Open, press Escape, reopen and tab | Dismissal and focus behavior correct | | |
| Labels | Inspect every input and accessible name | Clear programmatic labels | | |
| Contrast/zoom | Review text and zoom to 200% | Content remains usable | | |
| Mobile | Review at 375px width | No clipping/overlap; controls usable | | |

- Screen reader/assistive technology used (if available):
- Issues found:
- Fix commit(s):
- Screenshot/video paths:
- Final result and reviewer sign-off:

Do not mark a row PASS without performing the check.
