# SpendSmart: Academic Report Outline

Fill each section in your own words. Screenshots listed in section 10 must be taken by you from the running app.

## 1. Introduction
- What personal finance tracking is and why it matters for students.
- One paragraph about SpendSmart: a browser app using HTML, CSS and JavaScript.

## 2. Problem Statement
- People do not know where their money goes; spreadsheets are tedious; many apps need accounts or bank access.
- Need: a simple, private tool that works with no setup.

## 3. Objectives
- Record and manage income and expenses (CRUD).
- Search, filter and sort records.
- Monthly and category budgets with progress.
- Dashboard and charts from live data.
- Persist data in the browser; accessible and responsive design.

## 4. Existing and Proposed System
- **Existing:** paper notes, spreadsheets, bank apps (need accounts, not private, or manual formulas).
- **Proposed:** SpendSmart. Compare in a table: setup effort, privacy, budgets, charts, cost, offline use.

## 5. System Requirements
- **Hardware:** any computer or phone that runs a modern browser.
- **Software:** Chrome, Edge, Firefox or Safari (recent); a text editor (e.g. VS Code) for development.
- **Functional:** the features in sections 3 and 7. **Non-functional:** works offline, no server, readable contrast, responsive, data stays on the device.

## 6. System Architecture
- Three layers: **data** (`storage.js`, data arrays), **logic** (calculations, validation), **view** (render functions that build the DOM).
- Diagram idea: Browser page (index.html + CSS) → `app.js` → modules (`transactions`, `budget`, `analytics`, `dashboard`) → `utils.js` / `storage.js` → localStorage.
- Single shared object `window.App`; scripts loaded in a fixed order.
- Data flow: user action → event listener → validate → change data → save → `App.refresh()` redraws every view.
- Data structures: transaction object, budget object (describe fields).

## 7. Module Descriptions
- 7.1 Storage and utilities
- 7.2 Transactions (add/edit/delete, filters, CSV export)
- 7.3 Budgets
- 7.4 Analytics (SVG charts)
- 7.5 Dashboard
- 7.6 App shell: navigation, month picker, theme, settings

## 8. Implementation Details
- Building the page with `createElement` and `textContent` (why this prevents XSS).
- Dates stored as `YYYY-MM-DD` and built with local time.
- Money added up in whole paise to avoid floating-point errors.
- Event delegation for table buttons.
- Drawing SVG charts: scaling values to pixels, arcs for the donut.
- Handling errors: JSON parse in try/catch, validating loaded data, storage-full banner.
- Responsive CSS: sidebar to slide-in menu, table to cards on phones.
- Accessibility: labels, `aria-label`, focus outlines, text next to colour, chart tables.

## 9. Testing
- Use the checklist in `README.md` as the test table: test case, steps, expected result, actual result, pass/fail.
- Mention what was not tested (other browsers, screen readers).

## 10. Results and Screenshots to Capture
Capture these yourself:
1. Dashboard (light theme) with sample data
2. Dashboard (dark theme)
3. Transactions page with filters
4. Add-transaction dialog showing validation errors
5. Delete confirmation dialog
6. Budgets page with "Near limit" and "Over budget" items
7. Analytics page (all charts)
8. A "View as a table" section opened
9. Mobile view (about 360 px) with the menu open
10. An empty state

## 11. Limitations
Single device and browser, ~5 MB storage, not secure, no sync, no bank link, no import, ₹ only.

## 12. Future Scope
CSV import, recurring transactions, custom categories, savings goals, backup/restore, multi-currency, reports.

## 13. Conclusion
Summarise what was built, what you learned (DOM, events, localStorage, validation, responsive design) and how it meets the objectives.

## References
MDN Web Docs (HTML, CSS, JavaScript, localStorage, SVG), WCAG 2.1 guidelines.
