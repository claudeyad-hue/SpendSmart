# SpendSmart: Viva Questions and Answers

Answers are short and use examples from this project.

## HTML
**1. What is HTML?** The markup language that gives a web page its structure (headings, forms, tables, buttons).

**2. What is semantic HTML? Where did you use it?** Using tags that describe meaning: `<header>`, `<nav>`, `<main>`, `<aside>`, `<section>`, `<table>`. It helps screen readers and search engines.

**3. Why does every input have a `<label>`?** Screen-reader users hear what the field is for, and clicking the label focuses the input. The `for` attribute matches the input's `id`.

**4. What is the `<dialog>` element?** A built-in pop-up. `showModal()` opens it with a backdrop, traps focus, and Esc closes it. We use it for the transaction form and the confirm box.

**5. What are `aria-` attributes?** Extra information for assistive technology, e.g. `aria-label` on icon-only buttons, `aria-current="page"` on the active link, `aria-invalid` on a bad field.

## CSS
**6. What are CSS variables?** Named values like `--primary` defined in `:root` and used with `var(--primary)`. Changing them under `[data-theme="dark"]` switches the whole theme.

**7. How does dark mode work?** JavaScript sets `data-theme="dark"` on `<html>`; CSS redefines the variables. It is saved in localStorage, and light is the default.

**8. How is the layout responsive?** Flexbox and grid, `auto-fit`/`minmax` columns, and `@media` queries. On small screens the sidebar becomes a slide-in menu and the table becomes cards.

**9. Flexbox vs grid?** Flexbox lays items out in one direction (a row or a column); grid works in rows and columns together.

**10. Why do we not use colour alone to show status?** Colour-blind users may not see it. Badges also say "On track", "Near limit" or "Over budget".

## JavaScript basics
**11. Why vanilla JavaScript?** To show core skills with no framework, and to run directly from `file://`.

**12. `var`, `let`, `const`?** `var` is function-scoped (older style, used in these files); `let` and `const` are block-scoped; `const` cannot be reassigned.

**13. What is an IIFE and why use it?** `(function () { ... })();` runs at once and keeps its variables private, so only `window.App` is global.

**14. What is the `window.App` namespace?** One shared object (`App.Storage`, `App.Utils`, `App.Transactions`…) so files can share code without modules.

**15. Why not ES modules?** Browsers block `import`/`export` when a page is opened by double-clicking (`file://`).

**16. Why does script order matter?** `app.js` uses things defined in the other files, so it loads last.

## DOM and events
**17. What is the DOM?** The browser's tree of objects that represents the page. JavaScript changes the page by changing the DOM.

**18. Why `textContent` and not `innerHTML`?** `innerHTML` would run HTML typed by a user (XSS). `textContent` always treats it as plain text. Test: a description of `<img src=x onerror=alert(1)>` shows as text.

**19. What is event delegation?** One listener on a parent (the table body) handles clicks from many children, using `event.target.closest('button[data-action]')`. It also works for rows added later.

**20. What does `event.preventDefault()` do?** Stops the default action, e.g. the form reloading the page on submit.

**21. What is `App.refresh()`?** After any data change it redraws the month picker, dashboard, transactions, budgets and charts so everything matches the data.

## Arrays and objects
**22. Which array methods did you use?** `filter` (search and filters), `map`, `sort`, `forEach`, `push`, `some`.

**23. Why find records by id, not by position?** After sorting or filtering, positions change. An id always points to the same record.

**24. What does a transaction look like?** An object: `{ id, type, amount, category, date, description, createdAt }`.

**25. How do you sort by newest first?** `list.sort(function (a, b) { return a.date < b.date ? 1 : -1; })`. ISO dates (`YYYY-MM-DD`) sort correctly as text.

## CRUD
**26. What is CRUD?** Create, Read, Update, Delete. Add = `push`, view = render table, edit = change fields of the found object, delete = `filter` it out (after confirmation).

**27. How is editing done with the same form?** A hidden `transaction-id` field. If it has a value, submit updates that record; if empty, it creates a new one.

## JSON and localStorage
**28. What is JSON?** A text format for data. `JSON.stringify` turns an object into text; `JSON.parse` turns it back.

**29. What is localStorage?** Browser storage of key/value text, kept after closing the page. About 5 MB, per browser and device, not secure.

**30. Why `try/catch` around `JSON.parse`?** Stored text could be damaged. The catch lets the app fall back to a safe default instead of crashing.

**31. How do you avoid overwriting user data with the sample data?** Sample data is added only if the key does not exist yet (first visit). "Delete all" saves an empty list, so the key still exists.

**32. What if localStorage is blocked or full?** `setItem` throws; we catch it and show a warning banner. The app still works until the page closes.

## Validation
**33. What do you validate?** Amount (required, numbers only, more than 0, at most 2 decimals, a maximum), category (required), date (real date, not in the future), description (max 100 characters).

**34. Why validate in JavaScript when HTML has `required`?** We need custom messages, rules (like no future dates) and a consistent style. Forms use `novalidate`.

**35. How are errors shown accessibly?** Message text under the field, `aria-invalid="true"` on the input, and focus moved to the first bad field.

## Money, dates, charts
**36. Why is `0.1 + 0.2` a problem and how did you handle it?** Floating point gives `0.30000000000000004`. We add amounts as whole paise (`Math.round(amount * 100)`) and divide by 100 at the end.

**37. Why store dates as `YYYY-MM-DD` text?** It is easy to compare and sort, and avoids time-zone shifts that happen with `new Date("2026-10-18")` (which is UTC). We build dates with local values.

**38. How are the charts drawn?** Inline SVG created with `createElementNS`: `rect` for bars, `path` for the donut arcs and line, `circle` for dots. Values are scaled to pixels with `value / max * height`.

**39. Why a "View as a table" under each chart?** Not everyone can read charts. The table gives the exact numbers for screen-reader and keyboard users.

**40. How is the savings rate calculated?** `(income − expenses) / income × 100`. It shows "—" when income is 0.

## Responsive design and accessibility
**41. How does the mobile menu work?** On screens under 900 px the sidebar is hidden off-screen; the hamburger button adds the class `is-open`, and Esc or the overlay closes it.

**42. How do you support keyboard users?** Visible focus outlines, a skip link, all controls are real buttons/links, dialogs close with Esc, and buttons are at least 44 px.

## Project questions
**43. What are the limitations?** One browser/device, about 5 MB, not secure, no sync or bank link, ₹ only.

**44. How would you extend it?** CSV import, recurring transactions, custom categories, a backend database with login.

**45. How did you test it?** Manual checklist (README) plus a browser test run from `file://`: CRUD, validation, XSS text, persistence, corrupted storage, empty states, 360 px width. Not tested: other browsers, screen readers.
