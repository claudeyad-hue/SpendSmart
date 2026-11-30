/* =========================================================
   utils.js - small helpers used by every other file
   1. Categories      4. DOM builders
   2. Dates           5. Form errors
   3. Money           6. Toasts and the confirm dialog
   ========================================================= */
(function () {
  'use strict';

  var App = (window.App = window.App || {});

  function $(id) {
    return document.getElementById(id);
  }

  /* ---------- 1. CATEGORIES ---------- */

  // Nine expense categories (one chart colour each) and six income categories
  var EXPENSE_CATEGORIES = [
    'Food & Dining', 'Transport', 'Shopping', 'Bills & Utilities', 'Rent',
    'Health', 'Education', 'Entertainment', 'Other'
  ];
  var INCOME_CATEGORIES = [
    'Salary', 'Freelance', 'Pocket money', 'Investments', 'Gift', 'Other income'
  ];

  App.Categories = {
    expense: EXPENSE_CATEGORIES,
    income: INCOME_CATEGORIES,
    forType: function (type) {
      return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    },
    isValid: function (type, name) {
      return this.forType(type).indexOf(name) !== -1;
    },
    // Class name "series-1" ... "series-9" gives each expense category its colour
    seriesClass: function (name) {
      var index = EXPENSE_CATEGORIES.indexOf(name);
      return 'series-' + (index === -1 ? 8 : (index % 9) + 1);
    }
  };

  /* ---------- 2. DATES ----------
     Dates are stored as "YYYY-MM-DD" text and months as "YYYY-MM".
     We always build dates with local time so "today" never shifts
     because of time zones. */

  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function toISO(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function todayISO() {
    return toISO(new Date());
  }

  function currentMonthKey() {
    return todayISO().slice(0, 7);
  }

  // True only for real calendar dates such as 2026-02-28 (not 2026-02-30)
  function isValidISO(text) {
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) { return false; }
    var y = Number(text.slice(0, 4));
    var m = Number(text.slice(5, 7));
    var d = Number(text.slice(8, 10));
    var date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }

  function isValidMonthKey(text) {
    return typeof text === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(text);
  }

  // Move a month key forward or back: shiftMonth("2026-01", -1) is "2025-12"
  function shiftMonth(key, delta) {
    var y = Number(key.slice(0, 4));
    var m = Number(key.slice(5, 7));
    var date = new Date(y, m - 1 + delta, 1);
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1);
  }

  function daysInMonth(key) {
    var y = Number(key.slice(0, 4));
    var m = Number(key.slice(5, 7));
    return new Date(y, m, 0).getDate();
  }

  // "2026-10" gives "October 2026"
  function monthLabel(key) {
    return MONTH_NAMES[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4);
  }

  // "2026-10" gives "Oct 26" (short label for charts)
  function monthShort(key) {
    return MONTH_NAMES[Number(key.slice(5, 7)) - 1].slice(0, 3) + ' ' + key.slice(2, 4);
  }

  // "2026-10-18" gives "18 Oct 2026"
  function formatDate(iso) {
    return Number(iso.slice(8, 10)) + ' ' +
      MONTH_NAMES[Number(iso.slice(5, 7)) - 1].slice(0, 3) + ' ' + iso.slice(0, 4);
  }

  // The last `count` months, oldest first, ending at endKey
  function lastMonths(endKey, count) {
    var list = [];
    for (var i = count - 1; i >= 0; i--) {
      list.push(shiftMonth(endKey, -i));
    }
    return list;
  }

  /* ---------- 3. MONEY ----------
     Amounts are plain numbers with at most 2 decimals. When adding them up we
     work in paise (whole numbers) so 0.1 + 0.2 does not become 0.30000000000000004. */

  var MAX_AMOUNT = 100000000; // 10 crore
  var moneyFormatter = null;
  try {
    moneyFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  } catch (err) {
    moneyFormatter = null;
  }

  function formatMoney(amount) {
    if (moneyFormatter) { return moneyFormatter.format(amount); }
    return (amount < 0 ? '-' : '') + '₹' + Math.abs(amount).toFixed(2);
  }

  // Short form for chart axes: 1500 -> "₹1.5k", 250000 -> "₹2.5L"
  function formatMoneyShort(amount) {
    var abs = Math.abs(amount);
    var text;
    if (abs >= 10000000) { text = trim(abs / 10000000) + 'Cr'; }
    else if (abs >= 100000) { text = trim(abs / 100000) + 'L'; }
    else if (abs >= 1000) { text = trim(abs / 1000) + 'k'; }
    else { text = trim(abs); }
    return (amount < 0 ? '-' : '') + '₹' + text;
  }

  function trim(n) {
    return String(Math.round(n * 10) / 10);
  }

  function formatPercent(value) {
    return (Math.round(value * 10) / 10).toFixed(1) + '%';
  }

  function toCents(amount) {
    return Math.round(amount * 100);
  }

  // Add up a list of numbers safely
  function sum(numbers) {
    var cents = 0;
    for (var i = 0; i < numbers.length; i++) { cents += toCents(numbers[i]); }
    return cents / 100;
  }

  // Check text typed into an amount box. Returns { value, error }.
  function validateAmount(text) {
    var cleaned = String(text == null ? '' : text).replace(/[₹,\s]/g, '');
    if (cleaned === '') { return { value: null, error: 'Enter an amount.' }; }
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
      return { value: null, error: 'Enter a valid amount using numbers only, like 250 or 250.50.' };
    }
    var value = Number(cleaned);
    if (value <= 0) { return { value: null, error: 'The amount must be more than zero.' }; }
    if (value > MAX_AMOUNT) {
      return { value: null, error: 'The amount is too large. The maximum is ' + formatMoney(MAX_AMOUNT) + '.' };
    }
    return { value: value, error: '' };
  }

  // Short unique id such as "t_lq3k9x_4fz8"
  function newId() {
    return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  /* ---------- 4. DOM BUILDERS ----------
     We build elements with createElement and textContent. User text is never
     put into innerHTML, so something like <img onerror=...> shows as plain text. */

  // el('p', { class: 'row-sub', text: 'Hello' }, [childNode, 'more text'])
  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === null || value === undefined || value === false) { return; }
        if (key === 'text') { node.textContent = value; }
        else if (key === 'class') { node.className = value; }
        else { node.setAttribute(key, value === true ? '' : value); }
      });
    }
    appendAll(node, children);
    return node;
  }

  function appendAll(node, children) {
    if (children === null || children === undefined) { return; }
    [].concat(children).forEach(function (child) {
      if (child === null || child === undefined || child === false) { return; }
      node.appendChild(typeof child === 'object' ? child : document.createTextNode(String(child)));
    });
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';

  // Same idea for SVG shapes: svgEl('rect', { x: 0, width: 10 })
  function svgEl(tag, attrs, children) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined) { return; }
        if (key === 'text') { node.textContent = value; }
        else { node.setAttribute(key, value); }
      });
    }
    appendAll(node, children);
    return node;
  }

  // An icon from the sprite in index.html
  function icon(name, size) {
    var svg = svgEl('svg', {
      'class': 'icon', width: size || 18, height: size || 18,
      'aria-hidden': 'true', focusable: 'false'
    });
    svg.appendChild(svgEl('use', { href: '#icon-' + name }));
    return svg;
  }

  function clear(node) {
    while (node.firstChild) { node.removeChild(node.firstChild); }
  }

  // Fill a <select>. Items can be plain strings or { label, items } groups.
  function fillSelect(select, firstOption, items, selected) {
    clear(select);
    select.appendChild(el('option', { value: firstOption.value, text: firstOption.label }));
    items.forEach(function (item) {
      if (typeof item === 'string') {
        select.appendChild(el('option', { value: item, text: item }));
      } else if (item.group) {
        var group = el('optgroup', { label: item.group });
        item.options.forEach(function (o) {
          group.appendChild(el('option', { value: o.value, text: o.label }));
        });
        select.appendChild(group);
      } else {
        select.appendChild(el('option', { value: item.value, text: item.label }));
      }
    });
    select.value = selected || firstOption.value;
    // If the old value is gone, fall back to the first option
    if (select.value !== (selected || firstOption.value)) { select.value = firstOption.value; }
  }

  function focusMain() {
    var main = $('main-content');
    if (main) { main.focus({ preventScroll: true }); }
  }

  /* ---------- 5. FORM ERRORS ---------- */

  // Show (or clear) the message under a field. By default the message element
  // is "<inputId>-error". Pass errorId when the name is different.
  function setFieldError(inputId, message, errorId) {
    var input = $(inputId);
    var box = $(errorId || inputId + '-error');
    if (box) { box.textContent = message || ''; }
    if (input) {
      if (message) { input.setAttribute('aria-invalid', 'true'); }
      else { input.removeAttribute('aria-invalid'); }
    }
  }

  /* ---------- 6. TOASTS AND CONFIRM DIALOG ---------- */

  // type is "success" (default), "error" or "warning"
  function toast(message, type) {
    var container = $('toast-container');
    if (!container) { return; }
    var kind = type || 'success';
    var node = el('div', { 'class': 'toast' + (kind === 'success' ? '' : ' toast-' + kind), text: message });
    container.appendChild(node);
    while (container.children.length > 4) { container.removeChild(container.firstChild); }
    setTimeout(function () {
      node.classList.add('is-leaving');
      setTimeout(function () {
        if (node.parentNode) { node.parentNode.removeChild(node); }
      }, 250);
    }, kind === 'error' ? 6000 : 3500);
  }

  function openDialog(dialog) {
    if (typeof dialog.showModal === 'function') { dialog.showModal(); }
    else { dialog.setAttribute('open', ''); }
  }

  function closeDialog(dialog) {
    if (typeof dialog.close === 'function') { dialog.close(); }
    else { dialog.removeAttribute('open'); }
  }

  // Ask "Are you sure?". Returns a Promise that resolves to true or false.
  // confirmAction({ title, message, okText, danger })
  function confirmAction(options) {
    return new Promise(function (resolve) {
      var dialog = $('confirm-dialog');
      var okButton = $('confirm-ok');
      var cancelButton = $('confirm-cancel');
      var result = false;

      $('confirm-title').textContent = options.title || 'Are you sure?';
      $('confirm-message').textContent = options.message || '';
      okButton.textContent = options.okText || 'Delete';
      okButton.className = 'button ' + (options.danger === false ? 'button-primary' : 'button-danger');

      function onOk() { result = true; closeDialog(dialog); }
      function onCancel() { result = false; closeDialog(dialog); }
      function onClose() {
        okButton.removeEventListener('click', onOk);
        cancelButton.removeEventListener('click', onCancel);
        dialog.removeEventListener('close', onClose);
        resolve(result);
      }

      okButton.addEventListener('click', onOk);
      cancelButton.addEventListener('click', onCancel);
      dialog.addEventListener('close', onClose);
      openDialog(dialog);
      cancelButton.focus(); // safest choice is focused first
    });
  }

  // Shared state: the month chosen in the header
  App.State = { month: currentMonthKey() };

  App.Utils = {
    $: $,
    pad2: pad2,
    toISO: toISO,
    todayISO: todayISO,
    currentMonthKey: currentMonthKey,
    isValidISO: isValidISO,
    isValidMonthKey: isValidMonthKey,
    shiftMonth: shiftMonth,
    daysInMonth: daysInMonth,
    monthLabel: monthLabel,
    monthShort: monthShort,
    formatDate: formatDate,
    lastMonths: lastMonths,
    MAX_AMOUNT: MAX_AMOUNT,
    formatMoney: formatMoney,
    formatMoneyShort: formatMoneyShort,
    formatPercent: formatPercent,
    toCents: toCents,
    sum: sum,
    validateAmount: validateAmount,
    newId: newId,
    el: el,
    svgEl: svgEl,
    icon: icon,
    clear: clear,
    fillSelect: fillSelect,
    focusMain: focusMain,
    setFieldError: setFieldError,
    toast: toast,
    openDialog: openDialog,
    closeDialog: closeDialog,
    confirmAction: confirmAction
  };
})();
