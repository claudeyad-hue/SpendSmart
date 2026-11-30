# SpendSmart: Smart Expense & Budget Tracker

## Abstract
SpendSmart is a browser-based personal finance tracker. A user records income and expenses, sets monthly and per-category budgets, and sees where the money goes through a dashboard and simple charts. It is built only with HTML, CSS and vanilla JavaScript. All data is saved in the browser's `localStorage`, so there is no server, no login and no bank connection.

## Problem statement
Students and young earners often do not know where their money goes. Spreadsheets are tedious and many finance apps need accounts or bank access. SpendSmart gives a quick, private, no-setup way to track spending and compare it with a budget.

## Objectives
- Record, edit and delete income and expense transactions.
- Search, filter and sort transactions.
- Set a monthly budget and category budgets, and show progress against them.
- Show live totals, savings rate and charts that are calculated from the stored data.
- Work by double-clicking `index.html`, with data that survives a refresh.
- Be accessible (keyboard, labels, contrast) and responsive (phone to desktop).

## Technology stack
- HTML5, CSS3 (own stylesheet, no framework)
- Vanilla JavaScript (ES5/ES6 style, no modules, no libraries)
- Browser `localStorage`
- Inline SVG for icons and charts

## Features
- **Dashboard:** income, expenses, balance, savings rate, spending by category, budget progress, top categories, recent transactions. It follows the month chosen in the header.
- **Transactions:** add/edit in a dialog, delete with confirmation, search, filter by type/category/month, sort, Export CSV, and import CSV files.
- **Budgets:** one overall budget and one budget per expense category for each month, with "On track", "Near limit" (80%+) and "Over budget" labels. "Copy last month's budgets" button.
- **Savings goals:** create goals with an amount saved, target amount, and optional target date. Edit, remove, and track progress toward each goal.
- **Analytics:** category donut chart, income vs expenses for six months, spending trend line, top categories, and a "View as a table" version of each chart.
- **Settings:** load sample data, delete all data.
- Light theme by default, optional dark theme (saved).
- Validation with inline messages, toast messages, empty states.

## Folder structure
```
SpendSmart/
├── index.html
├── package.json        Railway start command and static server
├── css/
│   └── style.css
├── js/
│   ├── storage.js        safe localStorage load/save
│   ├── utils.js          dates, money, DOM builders, toasts, confirm dialog
│   ├── transactions.js   transaction data, table, filters, dialog, CSV
│   ├── budget.js         budgets and progress bars
│   ├── goals.js          savings-goal tracking
│   ├── analytics.js      SVG charts
│   ├── dashboard.js      dashboard numbers and lists
│   └── app.js            navigation, theme, month picker, settings, start-up
├── docs/
│   ├── REPORT_OUTLINE.md
│   └── VIVA_QA.md
└── README.md
```

## How to run

**Recommended (local server):**
1. Unzip the project and open the `SpendSmart` folder in VS Code.
2. Open a terminal in that folder.
3. Run `python -m http.server 8000` (or `py -m http.server 8000` on Windows).
4. Open `http://localhost:8000` in your browser.

You can also double-click `index.html` in many browsers, but browser storage behavior for `file://` pages varies. Use the local-server method if saving data or scripts behave inconsistently. No package installation or backend is required.

**Railway:** `package.json` includes a `start` script using the lightweight `serve` static server. Railway can install the dependency and serve the app on its assigned port.

The scripts are normal `<script>` tags loaded in a fixed order (`storage`, `utils`, `transactions`, `budget`, `goals`, `analytics`, `dashboard`, `app`). They share code through one global object, `window.App`. No `import`/`export` is used because browsers block modules on `file://`.

## How localStorage is used
| Key | Content |
|---|---|
| `spendsmart_transactions` | list of transactions |
| `spendsmart_budgets` | budgets per month |
| `spendsmart_goals` | savings goals and progress |
| `spendsmart_theme` | `light` or `dark` |
| `spendsmart_view` | last page opened |

- Data is saved after every change. Sample data is added only on the first visit; later loads never overwrite your data.
- Damaged data is detected and skipped instead of crashing the app.
- If storage is blocked or full, a banner explains that changes will not be kept.
- localStorage is **specific to one browser on one device**, limited to about **5 MB**, and **not secure or encrypted**. Never store passwords, card numbers or other sensitive information.

## Data format
A transaction: `{ id, type: "income"|"expense", amount, category, date: "YYYY-MM-DD", description, createdAt }`.
Budgets: `{ "2026-10": { overall: 26000, categories: { "Food & Dining": 4200 } } }`.

## Limitations
- Single user, single browser; no sync or backup (use Export CSV).
- No bank connection, recurring transactions or multiple currencies (amounts are in ₹).
- CSV import accepts the SpendSmart export format (Date, Type, Category, Description, Amount) and matching category names. It appends valid rows and reports skipped rows.
- Future-dated transactions are not allowed, and the month picker stops at the current month.

## Testing checklist

Run the repeatable static audit from the project folder with `python tests/audit.py`. It checks duplicate HTML IDs, referenced script paths, literal JavaScript-to-HTML ID references, and JavaScript syntax when Node.js is installed. Static checks cannot prove that every interaction works; complete the manual checks below in a real browser before presenting or deploying.

- [ ] Opens using the recommended local server with no browser-console errors
- [ ] First load is in the light theme
- [ ] All five navigation links work (and the mobile menu opens and closes)
- [ ] Add, edit (correct row changes) and delete (with confirmation) a transaction
- [ ] Empty amount, bad amount, missing category and future date are rejected with messages
- [ ] Typing `<img src=x onerror=alert(1)>` as a description shows plain text and runs nothing
- [ ] Search and the type/category/month filters give correct results; "Clear filters" works
- [ ] Overall and category budgets save, update and can be removed
- [ ] Dashboard numbers and charts change after adding or deleting data
- [ ] Data survives a page refresh; Delete all stays empty after refresh
- [ ] Corrupted localStorage does not crash the app
- [ ] Empty states appear (empty month, no data)
- [ ] Dark theme works and is remembered
- [ ] Export CSV downloads a file
- [ ] Import CSV appends valid rows and reports invalid rows; cancelling leaves data unchanged
- [ ] Savings goals can be added, edited and removed; progress survives a refresh
- [ ] No horizontal scroll at 360 px
- [ ] Layout at 360 px, 768 px and 1280 px
- [ ] Keyboard-only use (Tab, Enter, Esc closes dialogs)
- [ ] Other browsers (Firefox, Safari)

## Future enhancements
Recurring transactions, custom categories, multiple currencies, printable monthly report, optional backup/restore as a JSON file.
