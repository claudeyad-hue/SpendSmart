/* =========================================================
   budget.js - monthly and category budgets
   Budgets are saved per month, in this shape:
     { "2026-10": { overall: 28000, categories: { "Food & Dining": 4200 } } }
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;
  var S = App.Storage;
  var KEY = S.KEYS.budgets;

  var budgets = {};

  /* ---------- DATA ---------- */

  function isPositiveNumber(n) {
    return typeof n === 'number' && isFinite(n) && n > 0 && n <= U.MAX_AMOUNT;
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  // Keep only budgets that look right
  function cleanBudgets(data) {
    var clean = {};
    var dropped = false;
    if (!isPlainObject(data)) { return clean; }

    Object.keys(data).forEach(function (monthKey) {
      var entry = data[monthKey];
      if (!U.isValidMonthKey(monthKey) || !isPlainObject(entry)) { dropped = true; return; }

      var overall = isPositiveNumber(entry.overall) ? Math.round(entry.overall * 100) / 100 : null;
      var categories = {};
      if (isPlainObject(entry.categories)) {
        Object.keys(entry.categories).forEach(function (name) {
          if (App.Categories.isValid('expense', name) && isPositiveNumber(entry.categories[name])) {
            categories[name] = Math.round(entry.categories[name] * 100) / 100;
          } else { dropped = true; }
        });
      }
      if (overall !== null || Object.keys(categories).length > 0) {
        clean[monthKey] = { overall: overall, categories: categories };
      }
    });

    if (dropped) { S.reportProblem('some budgets'); }
    return clean;
  }

  function persist() {
    return S.save(KEY, budgets);
  }

  function buildSample() {
    var data = {};
    var thisMonth = U.currentMonthKey();
    for (var back = 0; back < 6; back++) {
      data[U.shiftMonth(thisMonth, -back)] = {
        overall: 26000,
        categories: {
          'Food & Dining': 4200,
          'Transport': 1200,
          'Shopping': 3500,
          'Entertainment': 1200
        }
      };
    }
    return data;
  }

  function init() {
    if (!S.has(KEY)) {
      budgets = buildSample();
      persist();
    } else {
      budgets = cleanBudgets(S.load(KEY, {}, isPlainObject));
    }
    bindEvents();
  }

  function setAll(data) {
    budgets = cleanBudgets(data);
    persist();
  }

  function getMonth(monthKey) {
    return budgets[monthKey] || { overall: null, categories: {} };
  }

  function ensureMonth(monthKey) {
    if (!budgets[monthKey]) { budgets[monthKey] = { overall: null, categories: {} }; }
    return budgets[monthKey];
  }

  // Remove a month's entry once it has nothing left in it
  function tidy(monthKey) {
    var b = budgets[monthKey];
    if (b && b.overall === null && Object.keys(b.categories).length === 0) { delete budgets[monthKey]; }
  }

  function hasAny(monthKey) {
    var b = getMonth(monthKey);
    return b.overall !== null || Object.keys(b.categories).length > 0;
  }

  // One row per budget with how much has been spent so far:
  // [{ key, name, budget, spent, isOverall }]  (overall budget first)
  function rows(monthKey) {
    var b = getMonth(monthKey);
    var result = [];

    if (b.overall !== null) {
      result.push({
        key: '__overall', name: 'Monthly budget (all expenses)', budget: b.overall,
        spent: App.Transactions.monthTotals(monthKey).expense, isOverall: true
      });
    }

    var spentByCategory = {};
    App.Transactions.categoryTotals(monthKey, 'expense').forEach(function (c) {
      spentByCategory[c.category] = c.total;
    });

    App.Categories.expense.forEach(function (name) {
      if (b.categories[name] !== undefined) {
        result.push({
          key: name, name: name, budget: b.categories[name],
          spent: spentByCategory[name] || 0, isOverall: false
        });
      }
    });
    return result;
  }

  /* ---------- PROGRESS ITEM (also used by the dashboard) ---------- */

  // Over 100% is red, 80% and up is amber, otherwise green.
  // The status is always written as text too, not just colour.
  function statusFor(percent) {
    if (percent >= 100) { return { label: 'Over budget', badge: 'badge-danger', fill: 'is-danger' }; }
    if (percent >= 80) { return { label: 'Near limit', badge: 'badge-warning', fill: 'is-warning' }; }
    return { label: 'On track', badge: 'badge-ok', fill: '' };
  }

  // tag is 'li' or 'div'. removable adds a Remove button.
  function buildItem(row, tag, removable) {
    var percent = row.budget > 0 ? (row.spent / row.budget) * 100 : 0;
    var status = statusFor(percent);
    var remaining = U.sum([row.budget, -row.spent]);
    var shown = Math.max(0, Math.min(100, percent));

    var header = U.el('div', { 'class': 'budget-item-header' }, [
      U.el('span', { 'class': 'budget-name', text: row.name }),
      U.el('span', { 'class': 'badge ' + status.badge, text: status.label })
    ]);

    var track = U.el('div', {
      'class': 'progress', role: 'progressbar',
      'aria-label': row.name + ' budget used',
      'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(shown)
    }, U.el('div', { 'class': 'progress-fill ' + status.fill }));
    track.firstChild.style.width = shown + '%';

    var figures = U.el('div', { 'class': 'budget-figures' }, [
      U.el('span', { text: 'Spent ' + U.formatMoney(row.spent) }),
      U.el('span', { text: 'Budget ' + U.formatMoney(row.budget) }),
      U.el('span', {
        text: remaining >= 0
          ? 'Left ' + U.formatMoney(remaining)
          : 'Over by ' + U.formatMoney(-remaining)
      }),
      U.el('span', { text: U.formatPercent(percent) + ' used' })
    ]);

    var item = U.el(tag, { 'class': 'budget-item' }, [header, track, figures]);

    if (removable) {
      header.appendChild(U.el('button', {
        type: 'button', 'class': 'icon-button is-danger',
        'data-key': row.key, 'data-action': 'remove-budget',
        'aria-label': 'Remove budget: ' + row.name
      }, U.icon('trash', 18)));
    }
    return item;
  }

  /* ---------- RENDER ---------- */

  function render() {
    var month = App.State.month;
    var b = getMonth(month);
    var all = rows(month);

    // Overall budget form and its progress bar
    var overallInput = U.$('overall-budget-amount');
    overallInput.value = b.overall !== null ? String(b.overall) : '';
    U.setFieldError('overall-budget-amount', '', 'overall-budget-error');

    var progressBox = U.$('overall-budget-progress');
    U.clear(progressBox);
    if (all.length > 0 && all[0].isOverall) { progressBox.appendChild(buildItem(all[0], 'div', false)); }

    // Category dropdown (keeps the choice while the page updates)
    var select = U.$('budget-category');
    U.fillSelect(select, { value: '', label: 'Choose a category' }, App.Categories.expense, select.value);

    // The list of all budgets
    var list = U.$('budget-list');
    U.clear(list);
    all.forEach(function (row) { list.appendChild(buildItem(row, 'li', true)); });

    var empty = U.$('budget-empty');
    empty.hidden = all.length > 0;
    list.hidden = all.length === 0;
    U.$('copy-budgets-btn').hidden = !(all.length === 0 && hasAny(U.shiftMonth(month, -1)));
  }

  /* ---------- FORMS AND ACTIONS ---------- */

  function onOverallSubmit(event) {
    event.preventDefault();
    var month = App.State.month;
    var result = U.validateAmount(U.$('overall-budget-amount').value);
    U.setFieldError('overall-budget-amount', result.error, 'overall-budget-error');
    if (result.error) { U.$('overall-budget-amount').focus(); return; }

    ensureMonth(month).overall = result.value;
    persist();
    U.toast('Monthly budget saved for ' + U.monthLabel(month) + '.');
    App.refresh();
  }

  function onCategorySubmit(event) {
    event.preventDefault();
    var month = App.State.month;
    var category = U.$('budget-category').value;
    var amount = U.validateAmount(U.$('budget-amount').value);

    var categoryError = '';
    if (!category) { categoryError = 'Choose a category.'; }
    else if (!App.Categories.isValid('expense', category)) { categoryError = 'Choose a category from the list.'; }

    U.setFieldError('budget-category', categoryError);
    U.setFieldError('budget-amount', amount.error);
    if (categoryError) { U.$('budget-category').focus(); return; }
    if (amount.error) { U.$('budget-amount').focus(); return; }

    var existed = ensureMonth(month).categories[category] !== undefined;
    budgets[month].categories[category] = amount.value;
    persist();

    U.$('budget-amount').value = '';
    U.$('budget-category').value = '';
    U.toast((existed ? 'Updated the ' : 'Saved a ') + category + ' budget for ' + U.monthLabel(month) + '.');
    App.refresh();
  }

  function removeBudget(key) {
    var month = App.State.month;
    var b = getMonth(month);
    var name = key === '__overall' ? 'the monthly budget' : 'the ' + key + ' budget';

    U.confirmAction({
      title: 'Remove this budget?',
      message: 'This removes ' + name + ' for ' + U.monthLabel(month) + '. Your transactions are not changed.',
      okText: 'Remove'
    }).then(function (yes) {
      if (!yes || !b) { return; }
      if (key === '__overall') { ensureMonth(month).overall = null; }
      else { delete ensureMonth(month).categories[key]; }
      tidy(month);
      persist();
      App.refresh();
      U.toast('Budget removed.');
      U.focusMain();
    });
  }

  function copyFromPreviousMonth() {
    var month = App.State.month;
    var previous = getMonth(U.shiftMonth(month, -1));
    if (!hasAny(U.shiftMonth(month, -1))) {
      U.toast('Last month has no budgets to copy.', 'warning');
      return;
    }
    var copy = ensureMonth(month);
    copy.overall = previous.overall;
    copy.categories = JSON.parse(JSON.stringify(previous.categories));
    persist();
    App.refresh();
    U.toast('Copied budgets from ' + U.monthLabel(U.shiftMonth(month, -1)) + '.');
  }

  function bindEvents() {
    U.$('overall-budget-form').addEventListener('submit', onOverallSubmit);
    U.$('category-budget-form').addEventListener('submit', onCategorySubmit);
    U.$('copy-budgets-btn').addEventListener('click', copyFromPreviousMonth);
    U.$('budget-list').addEventListener('click', function (event) {
      var button = event.target.closest('button[data-action="remove-budget"]');
      if (button) { removeBudget(button.getAttribute('data-key')); }
    });
  }

  App.Budget = {
    init: init,
    render: render,
    setAll: setAll,
    buildSample: buildSample,
    rows: rows,
    buildItem: buildItem
  };
})();
