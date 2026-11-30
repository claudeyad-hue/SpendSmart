/* =========================================================
   transactions.js - income and expense records
   1. Data (load, save, clean up)       4. Table and filters
   2. Sample data                       5. Add / edit dialog and validation
   3. Calculations used by other files  6. Delete, CSV export and import
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;
  var S = App.Storage;
  var KEY = S.KEYS.transactions;
  var MAX_DESCRIPTION = 100;
  var MIN_DATE = '2000-01-01';

  // The list of all transactions (kept in memory, saved after each change)
  var items = [];

  /* ---------- 1. DATA ---------- */

  // Keep only records that look right. Returns the clean list.
  function cleanList(list) {
    var seen = {};
    var clean = [];
    var dropped = 0;

    list.forEach(function (t) {
      var ok = t && typeof t === 'object' &&
        typeof t.id === 'string' && t.id !== '' && !seen[t.id] &&
        (t.type === 'income' || t.type === 'expense') &&
        typeof t.amount === 'number' && isFinite(t.amount) && t.amount > 0 && t.amount <= U.MAX_AMOUNT &&
        U.isValidISO(t.date) && t.date >= MIN_DATE && t.date <= U.todayISO();
      if (!ok) { dropped++; return; }

      seen[t.id] = true;
      var description = typeof t.description === 'string' ? t.description.trim().slice(0, MAX_DESCRIPTION) : '';
      var category = App.Categories.isValid(t.type, t.category)
        ? t.category
        : (t.type === 'income' ? 'Other income' : 'Other');
      clean.push({
        id: t.id,
        type: t.type,
        amount: Math.round(t.amount * 100) / 100,
        category: category,
        date: t.date,
        description: description,
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : t.date + 'T00:00:00.000Z'
      });
    });

    if (dropped > 0) { S.reportProblem('some transactions'); }
    return clean;
  }

  function persist() {
    return S.save(KEY, items);
  }

  // Newest date first; for the same date, the most recently added first
  function newestFirst(a, b) {
    if (a.date !== b.date) { return a.date < b.date ? 1 : -1; }
    if (a.createdAt !== b.createdAt) { return a.createdAt < b.createdAt ? 1 : -1; }
    return a.id < b.id ? 1 : -1;
  }

  function init() {
    // Sample data is added only on the very first visit (the key does not exist yet)
    if (!S.has(KEY)) {
      items = buildSample();
      persist();
    } else {
      items = cleanList(S.load(KEY, [], Array.isArray));
    }
    bindEvents();
  }

  function setAll(list) {
    items = cleanList(list);
    persist();
  }

  function getAll() {
    return items.slice();
  }

  /* ---------- 2. SAMPLE DATA ----------
     Dates are worked out from today, so the demo never goes stale.
     Amounts vary in a fixed pattern (no randomness) so every load looks the same. */

  function buildSample() {
    var list = [];
    var today = U.todayISO();
    var thisMonth = U.currentMonthKey();

    // day of month, type, category, usual amount, how much it varies, description,
    // every (2 means "every second month")
    var plan = [
      [1, 'income', 'Salary', 42000, 0, 'Monthly salary'],
      [15, 'income', 'Freelance', 6000, 3000, 'Freelance project', 2],
      [20, 'income', 'Investments', 800, 400, 'Dividend payout', 3],
      [2, 'expense', 'Rent', 12000, 0, 'Monthly rent'],
      [5, 'expense', 'Bills & Utilities', 1500, 500, 'Electricity bill'],
      [8, 'expense', 'Bills & Utilities', 600, 0, 'Internet plan'],
      [3, 'expense', 'Food & Dining', 420, 200, 'Groceries'],
      [6, 'expense', 'Food & Dining', 650, 300, 'Dinner out'],
      [10, 'expense', 'Food & Dining', 380, 150, 'Lunch'],
      [13, 'expense', 'Food & Dining', 900, 400, 'Weekly groceries'],
      [17, 'expense', 'Food & Dining', 520, 200, 'Cafe with friends'],
      [21, 'expense', 'Food & Dining', 700, 300, 'Food delivery'],
      [26, 'expense', 'Food & Dining', 450, 200, 'Groceries'],
      [7, 'expense', 'Transport', 300, 150, 'Metro card top-up'],
      [16, 'expense', 'Transport', 450, 200, 'Cab ride'],
      [25, 'expense', 'Transport', 350, 150, 'Fuel'],
      [12, 'expense', 'Shopping', 1800, 800, 'Clothes'],
      [22, 'expense', 'Shopping', 1200, 700, 'Online order'],
      [9, 'expense', 'Entertainment', 600, 300, 'Movie night'],
      [20, 'expense', 'Entertainment', 500, 250, 'Streaming subscription'],
      [11, 'expense', 'Education', 900, 400, 'Course material', 2],
      [18, 'expense', 'Health', 700, 300, 'Pharmacy', 3]
    ];

    for (var back = 5; back >= 0; back--) {
      var monthKey = U.shiftMonth(thisMonth, -back);
      var lastDay = U.daysInMonth(monthKey);

      for (var i = 0; i < plan.length; i++) {
        var p = plan[i];
        if (p[6] && back % p[6] !== 0) { continue; }

        var date = monthKey + '-' + U.pad2(Math.min(p[0], lastDay));
        if (date > today) { continue; } // never create future dates

        var step = ((back * 7 + i * 13 + 5) % 11) - 5; // a fixed pattern from -5 to +5
        var amount = Math.max(10, Math.round((p[3] + (step * p[4]) / 5) / 10) * 10);

        list.push({
          id: 'sample_' + monthKey + '_' + i,
          type: p[1],
          amount: amount,
          category: p[2],
          date: date,
          description: p[5],
          createdAt: date + 'T09:00:00.000Z'
        });
      }
    }
    return list;
  }

  /* ---------- 3. CALCULATIONS ---------- */

  function inMonth(monthKey) {
    return items.filter(function (t) { return t.date.slice(0, 7) === monthKey; });
  }

  // { income, expense, balance } for a list of transactions
  function totalsOf(list) {
    var income = [];
    var expense = [];
    list.forEach(function (t) { (t.type === 'income' ? income : expense).push(t.amount); });
    var inc = U.sum(income);
    var exp = U.sum(expense);
    return { income: inc, expense: exp, balance: U.sum([inc, -exp]) };
  }

  function monthTotals(monthKey) {
    return totalsOf(inMonth(monthKey));
  }

  // Expense (or income) per category for one month, biggest first:
  // [{ category: 'Rent', total: 12000 }, ...]
  function categoryTotals(monthKey, type) {
    var wanted = type || 'expense';
    var map = {};
    inMonth(monthKey).forEach(function (t) {
      if (t.type !== wanted) { return; }
      (map[t.category] = map[t.category] || []).push(t.amount);
    });
    return Object.keys(map)
      .map(function (category) { return { category: category, total: U.sum(map[category]) }; })
      .sort(function (a, b) { return b.total - a.total || (a.category < b.category ? -1 : 1); });
  }

  // Income and expenses for each month key in the list
  function monthlyTotals(monthKeys) {
    return monthKeys.map(function (key) {
      var t = monthTotals(key);
      return { key: key, income: t.income, expense: t.expense };
    });
  }

  function recent(monthKey, count) {
    return inMonth(monthKey).sort(newestFirst).slice(0, count);
  }

  /* ---------- 4. TABLE AND FILTERS ---------- */

  var monthOptionsKey = ''; // remembers which months are in the dropdown

  function filterValues() {
    return {
      search: U.$('filter-search').value.trim().toLowerCase(),
      type: U.$('filter-type').value,
      category: U.$('filter-category').value,
      month: U.$('filter-month').value,
      sort: U.$('filter-sort').value
    };
  }

  function hasActiveFilters(f) {
    return f.search !== '' || f.type !== 'all' || f.category !== 'all' || f.month !== 'all';
  }

  function getFiltered() {
    var f = filterValues();
    var list = items.filter(function (t) {
      if (f.type !== 'all' && t.type !== f.type) { return false; }
      if (f.category !== 'all' && t.category !== f.category) { return false; }
      if (f.month !== 'all' && t.date.slice(0, 7) !== f.month) { return false; }
      if (f.search) {
        var text = (t.description + ' ' + t.category).toLowerCase();
        if (text.indexOf(f.search) === -1) { return false; }
      }
      return true;
    });

    list.sort(function (a, b) {
      if (f.sort === 'date-asc') { return -newestFirst(a, b); }
      if (f.sort === 'amount-desc') { return b.amount - a.amount || newestFirst(a, b); }
      if (f.sort === 'amount-asc') { return a.amount - b.amount || newestFirst(a, b); }
      return newestFirst(a, b);
    });
    return list;
  }

  // The category dropdown never changes, so it is filled once
  function fillCategoryFilter() {
    var cats = App.Categories;
    U.fillSelect(U.$('filter-category'), { value: 'all', label: 'All categories' }, [
      { group: 'Expense', options: cats.expense.map(function (c) { return { value: c, label: c }; }) },
      { group: 'Income', options: cats.income.map(function (c) { return { value: c, label: c }; }) }
    ], 'all');
  }

  // The month dropdown lists the months that have data
  function fillMonthFilter() {
    var seen = {};
    items.forEach(function (t) { seen[t.date.slice(0, 7)] = true; });
    var keys = Object.keys(seen).sort().reverse();
    var signature = keys.join(',');
    if (signature === monthOptionsKey) { return; }
    monthOptionsKey = signature;

    var select = U.$('filter-month');
    var current = select.value;
    U.fillSelect(select, { value: 'all', label: 'All months' },
      keys.map(function (k) { return { value: k, label: U.monthLabel(k) }; }), current);
  }

  function buildRow(t) {
    var isIncome = t.type === 'income';
    var label = t.description || t.category;
    var tr = U.el('tr');

    tr.appendChild(U.el('td', { 'data-label': 'Date', text: U.formatDate(t.date) }));
    tr.appendChild(U.el('td', { 'data-label': 'Description', text: t.description || '—' }));
    tr.appendChild(U.el('td', { 'data-label': 'Category', text: t.category }));
    tr.appendChild(U.el('td', {
      'class': 'cell-amount ' + (isIncome ? 'amount-income' : 'amount-expense'),
      'data-label': 'Amount'
    }, [
      U.el('span', { 'class': 'visually-hidden', text: isIncome ? 'Income ' : 'Expense ' }),
      (isIncome ? '+' : '−') + U.formatMoney(t.amount)
    ]));

    var edit = U.el('button', {
      type: 'button', 'class': 'icon-button', 'data-action': 'edit', 'data-id': t.id,
      'aria-label': 'Edit transaction: ' + label
    }, U.icon('edit', 18));
    var remove = U.el('button', {
      type: 'button', 'class': 'icon-button is-danger', 'data-action': 'delete', 'data-id': t.id,
      'aria-label': 'Delete transaction: ' + label
    }, U.icon('trash', 18));
    tr.appendChild(U.el('td', { 'class': 'cell-actions' }, [edit, remove]));
    return tr;
  }

  function render() {
    fillMonthFilter();

    var list = getFiltered();
    var body = U.$('transaction-list');
    U.clear(body);
    list.forEach(function (t) { body.appendChild(buildRow(t)); });

    var empty = U.$('transaction-empty');
    var count = U.$('transaction-count');

    if (list.length === 0) {
      var filtered = hasActiveFilters(filterValues());
      empty.hidden = false;
      empty.dataset.mode = filtered ? 'filtered' : 'add';
      U.$('transaction-empty-title').textContent = filtered ? 'No matching transactions' : 'No transactions yet';
      U.$('transaction-empty-text').textContent = filtered
        ? 'Nothing matches your search or filters. Try changing them.'
        : 'Add your first income or expense to get started.';
      U.$('transaction-empty-action').textContent = filtered ? 'Clear filters' : 'Add transaction';
      count.textContent = items.length === 0 ? '' : 'Showing 0 of ' + items.length + ' transactions';
    } else {
      empty.hidden = true;
      count.textContent = 'Showing ' + list.length + ' of ' + items.length +
        (items.length === 1 ? ' transaction' : ' transactions');
    }
  }

  function clearFilters() {
    U.$('filter-search').value = '';
    U.$('filter-type').value = 'all';
    U.$('filter-category').value = 'all';
    U.$('filter-month').value = 'all';
    U.$('filter-sort').value = 'date-desc';
    render();
  }

  /* ---------- 5. ADD / EDIT DIALOG AND VALIDATION ---------- */

  var FIELD_IDS = ['transaction-type', 'transaction-amount', 'transaction-category',
    'transaction-date', 'transaction-description'];

  function selectedType() {
    return U.$('type-income').checked ? 'income' : 'expense';
  }

  function fillFormCategories(selected) {
    U.fillSelect(U.$('transaction-category'), { value: '', label: 'Choose a category' },
      App.Categories.forType(selectedType()), selected || '');
  }

  function clearFormErrors() {
    FIELD_IDS.forEach(function (id) { U.setFieldError(id, ''); });
  }

  // mode is "add" or "edit"; t is the transaction being edited
  function openDialog(mode, t) {
    var dialog = U.$('transaction-dialog');
    clearFormErrors();

    var isEdit = mode === 'edit' && t;
    U.$('transaction-dialog-title').textContent = isEdit ? 'Edit transaction' : 'Add transaction';
    U.$('transaction-submit').textContent = isEdit ? 'Save changes' : 'Save transaction';
    U.$('transaction-id').value = isEdit ? t.id : '';

    U.$('type-expense').checked = !(isEdit && t.type === 'income');
    U.$('type-income').checked = !!(isEdit && t.type === 'income');
    fillFormCategories(isEdit ? t.category : '');

    U.$('transaction-amount').value = isEdit ? String(t.amount) : '';
    U.$('transaction-date').value = isEdit ? t.date : U.todayISO();
    U.$('transaction-date').max = U.todayISO();
    U.$('transaction-date').min = MIN_DATE;
    U.$('transaction-description').value = isEdit ? t.description : '';

    U.openDialog(dialog);
    U.$('transaction-amount').focus();
  }

  // Check the form. Returns { ok, values } and shows messages under bad fields.
  function validateForm() {
    clearFormErrors();
    var errors = []; // [fieldId, message]

    var type = selectedType();

    var amount = U.validateAmount(U.$('transaction-amount').value);
    if (amount.error) { errors.push(['transaction-amount', amount.error]); }

    var category = U.$('transaction-category').value;
    if (!category) { errors.push(['transaction-category', 'Choose a category.']); }
    else if (!App.Categories.isValid(type, category)) {
      errors.push(['transaction-category', 'Choose a category from the list.']);
    }

    var date = U.$('transaction-date').value;
    if (!date) { errors.push(['transaction-date', 'Choose a date.']); }
    else if (!U.isValidISO(date)) { errors.push(['transaction-date', 'Enter a valid date.']); }
    else if (date > U.todayISO()) { errors.push(['transaction-date', 'The date cannot be in the future.']); }
    else if (date < MIN_DATE) { errors.push(['transaction-date', 'The date must be in 2000 or later.']); }

    var description = U.$('transaction-description').value.trim();
    if (description.length > MAX_DESCRIPTION) {
      errors.push(['transaction-description',
        'Keep the description to ' + MAX_DESCRIPTION + ' characters or fewer (now ' + description.length + ').']);
    }

    errors.forEach(function (e) { U.setFieldError(e[0], e[1]); });
    if (errors.length > 0) {
      U.$(errors[0][0]).focus();
      return { ok: false };
    }
    return { ok: true, values: { type: type, amount: amount.value, category: category, date: date, description: description } };
  }

  function onSubmit(event) {
    event.preventDefault();
    var result = validateForm();
    if (!result.ok) { return; }

    var v = result.values;
    var id = U.$('transaction-id').value;
    var message;

    if (id) {
      var existing = items.filter(function (t) { return t.id === id; })[0];
      if (!existing) {
        U.closeDialog(U.$('transaction-dialog'));
        U.toast('That transaction no longer exists.', 'error');
        return;
      }
      existing.type = v.type;
      existing.amount = v.amount;
      existing.category = v.category;
      existing.date = v.date;
      existing.description = v.description;
      message = 'Transaction updated.';
    } else {
      items.push({
        id: U.newId(), type: v.type, amount: v.amount, category: v.category,
        date: v.date, description: v.description, createdAt: new Date().toISOString()
      });
      message = 'Transaction saved.';
    }

    persist();
    U.closeDialog(U.$('transaction-dialog'));

    var savedMonth = v.date.slice(0, 7);
    if (savedMonth !== App.State.month) {
      message += ' It is in ' + U.monthLabel(savedMonth) + '.';
    }
    U.toast(message);
    App.refresh();
  }

  /* ---------- 6. DELETE AND CSV EXPORT ---------- */

  function deleteTransaction(id) {
    var t = items.filter(function (x) { return x.id === id; })[0];
    if (!t) { return; }
    var name = t.description || t.category;

    U.confirmAction({
      title: 'Delete this transaction?',
      message: name + ' (' + U.formatMoney(t.amount) + ' on ' + U.formatDate(t.date) + ') will be removed. This cannot be undone.',
      okText: 'Delete'
    }).then(function (yes) {
      if (!yes) { return; }
      items = items.filter(function (x) { return x.id !== id; }); // find by id, not by position
      persist();
      App.refresh();
      U.toast('Transaction deleted.');
      U.focusMain();
    });
  }

  // Wrap text in quotes for CSV. A leading = + - @ could run as a formula in
  // Excel, so we put an apostrophe in front.
  function csvCell(value) {
    var text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) { text = "'" + text; }
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    if (items.length === 0) {
      U.toast('There are no transactions to export yet.', 'warning');
      return;
    }
    var rows = [['Date', 'Type', 'Category', 'Description', 'Amount (INR)']];
    items.slice().sort(newestFirst).forEach(function (t) {
      rows.push([t.date, t.type === 'income' ? 'Income' : 'Expense', t.category, t.description, t.amount.toFixed(2)]);
    });
    var csv = rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');

    // "﻿" lets Excel read special characters correctly
    var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = U.el('a', { href: url, download: 'spendsmart-' + U.todayISO() + '.csv' });
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    U.toast('Exported ' + items.length + (items.length === 1 ? ' transaction.' : ' transactions.'));
  }

  // Parse quoted CSV cells (including commas and newlines) without using eval or HTML.
  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var quoted = false;
    text = String(text || '').replace(/^\uFEFF/, '');

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '"') {
        if (quoted && text.charAt(i + 1) === '"') { cell += '"'; i++; }
        else { quoted = !quoted; }
      } else if (ch === ',' && !quoted) {
        row.push(cell); cell = '';
      } else if ((ch === '\n' || ch === '\r') && !quoted) {
        row.push(cell); cell = '';
        if (row.some(function (value) { return value.trim() !== ''; })) { rows.push(row); }
        row = [];
        if (ch === '\r' && text.charAt(i + 1) === '\n') { i++; }
      } else if (ch === '\n' || ch === '\r') {
        cell += '\n';
        if (ch === '\r' && text.charAt(i + 1) === '\n') { i++; }
      } else { cell += ch; }
    }
    if (quoted) { return { error: 'The CSV has an unfinished quoted value.' }; }
    row.push(cell);
    if (row.some(function (value) { return value.trim() !== ''; })) { rows.push(row); }
    return { rows: rows };
  }

  function importCsvText(text) {
    var parsed = parseCsv(text);
    if (parsed.error) { U.toast(parsed.error, 'error'); return; }
    if (parsed.rows.length < 2) { U.toast('This CSV has no transaction rows to import.', 'warning'); return; }

    var headers = parsed.rows[0].map(function (value) {
      return value.trim().toLowerCase().replace(/[^a-z]/g, '');
    });
    var dateCol = headers.indexOf('date');
    var typeCol = headers.indexOf('type');
    var categoryCol = headers.indexOf('category');
    var descriptionCol = headers.indexOf('description');
    var amountCol = -1;
    for (var h = 0; h < headers.length; h++) {
      if (headers[h].indexOf('amount') === 0) { amountCol = h; break; }
    }
    if (dateCol < 0 || typeCol < 0 || categoryCol < 0 || amountCol < 0) {
      U.toast('CSV needs Date, Type, Category and Amount columns.', 'error');
      return;
    }

    var imported = [];
    var skipped = 0;
    for (var r = 1; r < parsed.rows.length; r++) {
      var cells = parsed.rows[r];
      var typeText = String(cells[typeCol] || '').trim().toLowerCase();
      var type = typeText === 'income' ? 'income' : (typeText === 'expense' ? 'expense' : '');
      var amountText = String(cells[amountCol] || '').trim().replace(/,/g, '');
      var amount = U.validateAmount(amountText);
      var category = String(cells[categoryCol] || '').trim();
      var date = String(cells[dateCol] || '').trim();
      var description = descriptionCol >= 0 ? String(cells[descriptionCol] || '').trim() : '';
      var valid = type && !amount.error && App.Categories.isValid(type, category) &&
        U.isValidISO(date) && date >= MIN_DATE && date <= U.todayISO() && description.length <= MAX_DESCRIPTION;
      if (!valid) { skipped++; continue; }
      imported.push({
        id: U.newId(), type: type, amount: amount.value, category: category,
        date: date, description: description, createdAt: new Date().toISOString()
      });
    }

    if (imported.length === 0) {
      U.toast('No valid transactions found. Check the dates, amounts, types and category names.', 'warning');
      return;
    }

    var summary = 'Add ' + imported.length + (imported.length === 1 ? ' valid transaction' : ' valid transactions') +
      ' to your existing list?';
    if (skipped) { summary += ' ' + skipped + (skipped === 1 ? ' row will be skipped.' : ' rows will be skipped.'); }
    summary += ' Current transactions will stay in place.';
    U.confirmAction({ title: 'Import CSV transactions?', message: summary, okText: 'Import transactions', danger: false })
      .then(function (yes) {
        if (!yes) { return; }
        items = items.concat(imported);
        persist();
        App.refresh();
        U.toast('Imported ' + imported.length + ' ' + (imported.length === 1 ? 'transaction' : 'transactions') +
          (skipped ? '; skipped ' + skipped + ' invalid ' + (skipped === 1 ? 'row.' : 'rows.') : '.'));
      });
  }

  function onCsvFile(event) {
    var file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) { return; }
    if (file.size > 2 * 1024 * 1024) {
      U.toast('Choose a CSV smaller than 2 MB.', 'error');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () { importCsvText(reader.result); };
    reader.onerror = function () { U.toast('Could not read that CSV file.', 'error'); };
    reader.readAsText(file);
  }

  /* ---------- EVENTS ---------- */

  function bindEvents() {
    fillCategoryFilter();

    // Any button marked data-add-transaction opens the dialog
    document.addEventListener('click', function (event) {
      var button = event.target.closest('[data-add-transaction]');
      if (button) { openDialog('add'); }
    });

    // Filters
    var form = U.$('filter-form');
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    U.$('filter-clear').addEventListener('click', clearFilters);

    // The big button in the empty state either adds or clears filters
    U.$('transaction-empty-action').addEventListener('click', function () {
      if (U.$('transaction-empty').dataset.mode === 'filtered') { clearFilters(); }
      else { openDialog('add'); }
    });

    // Edit and delete buttons in the table (one listener for the whole table)
    U.$('transaction-list').addEventListener('click', function (event) {
      var button = event.target.closest('button[data-action]');
      if (!button) { return; }
      var id = button.getAttribute('data-id');
      if (button.getAttribute('data-action') === 'delete') {
        deleteTransaction(id);
      } else {
        var t = items.filter(function (x) { return x.id === id; })[0];
        if (t) { openDialog('edit', t); }
      }
    });

    U.$('export-csv-btn').addEventListener('click', exportCsv);
    U.$('import-csv-btn').addEventListener('click', function () { U.$('import-csv-input').click(); });
    U.$('import-csv-input').addEventListener('change', onCsvFile);

    // Dialog
    U.$('transaction-form').addEventListener('submit', onSubmit);
    U.$('transaction-close').addEventListener('click', function () { U.closeDialog(U.$('transaction-dialog')); });
    U.$('transaction-cancel').addEventListener('click', function () { U.closeDialog(U.$('transaction-dialog')); });
    U.$('type-expense').addEventListener('change', function () { fillFormCategories(''); });
    U.$('type-income').addEventListener('change', function () { fillFormCategories(''); });
  }

  App.Transactions = {
    init: init,
    render: render,
    getAll: getAll,
    setAll: setAll,
    buildSample: buildSample,
    monthItems: inMonth,
    monthTotals: monthTotals,
    categoryTotals: categoryTotals,
    monthlyTotals: monthlyTotals,
    recent: recent,
    openDialog: openDialog
  };
})();
